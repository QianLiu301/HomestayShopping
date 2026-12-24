"""腾讯云 OCR：住宿登记证件自动识别

支持：护照（MLIDPassportOCR）、港澳/台湾居民来往大陆通行证（MainlandPermitOCR）、
居民身份证人像面（IDCardOCR）。

只用 requests 手写 TC3-HMAC-SHA256 签名，不引入腾讯云 SDK。
未配置 TENCENTCLOUD_SECRET_ID / TENCENTCLOUD_SECRET_KEY 时 is_enabled() 为 False，
登记页照常手动填写。

每月调用上限：OCR_MONTHLY_LIMIT，按接口分别计算（腾讯云每个接口每月各 1000 次免费额度，
默认 1000；0 = 关闭识别）。回乡证和台胞证共用 MainlandPermitOCR，共用一份额度。
计数存在 settings 表（key = ocr_usage_<接口>_YYYY-MM，按北京时间分月），每次调用前先占一次额度，
失败的调用也算（腾讯云部分失败请求同样计费）。用满后本月不再识别，客人手动填写。

recognize() 返回统一结构（识别不到的字段为空字符串），失败返回 None，从不抛异常：
    {document_no, surname, given_name, name_cn, date_of_birth (YYYY-MM-DD),
     nationality (ISO 3166 三位码，护照才有), issuing_country}
"""
import base64
import hashlib
import hmac
import json
import os
import re
import time
from datetime import date, datetime, timezone

import requests
from flask import current_app

HOST = 'ocr.tencentcloudapi.com'
SERVICE = 'ocr'
VERSION = '2018-11-19'
TIMEOUT = 10

ACTIONS = {
    'passport': 'MLIDPassportOCR',
    'hkmo': 'MainlandPermitOCR',
    'taiwan': 'MainlandPermitOCR',
    'idcard': 'IDCardOCR',
}


def is_enabled():
    return bool(os.getenv('TENCENTCLOUD_SECRET_ID') and os.getenv('TENCENTCLOUD_SECRET_KEY'))


def monthly_limit():
    try:
        return max(0, int(os.getenv('OCR_MONTHLY_LIMIT', '1000')))
    except ValueError:
        return 1000


def _usage_key(action):
    from app.models import china_now
    return f"ocr_usage_{action}_{china_now().strftime('%Y-%m')}"


def usage_this_month(doc_type):
    from app.models import Setting
    try:
        return int(Setting.get_value(_usage_key(ACTIONS[doc_type]), '0'))
    except (TypeError, ValueError):
        return 0


def _reserve_quota(action):
    """原子地占用该接口本月一次额度；已用满返回 False。"""
    from app import db
    from app.models import Setting
    limit = monthly_limit()
    if limit <= 0:
        return False
    key = _usage_key(action)
    sql = db.text("UPDATE settings SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) "
                  "WHERE key = :k AND CAST(value AS INTEGER) < :lim")
    try:
        if db.session.execute(sql, {'k': key, 'lim': limit}).rowcount:
            db.session.commit()
            return True
        if Setting.query.filter_by(key=key).first() is None:
            db.session.add(Setting(key=key, value='1', description=f'腾讯云 OCR {action} 本月调用次数'))
            db.session.commit()
            return True
        db.session.rollback()
        current_app.logger.warning(f'[ocr] {action} monthly limit {limit} reached, paused until next month')
        return False
    except Exception as e:
        db.session.rollback()
        current_app.logger.warning(f'[ocr] quota check failed: {e}')
        return False


def is_available(doc_type):
    """已配置密钥、且该证件对应接口本月额度未用完。"""
    return doc_type in ACTIONS and is_enabled() and usage_this_month(doc_type) < monthly_limit()


def _sign(key, msg):
    return hmac.new(key, msg.encode('utf-8'), hashlib.sha256).digest()


def build_headers(action, payload, secret_id, secret_key, region, timestamp):
    """按腾讯云 API 3.0 规范生成 TC3-HMAC-SHA256 请求头。"""
    day = datetime.fromtimestamp(timestamp, tz=timezone.utc).strftime('%Y-%m-%d')
    content_type = 'application/json'
    canonical_headers = f'content-type:{content_type}\nhost:{HOST}\n'
    signed_headers = 'content-type;host'
    canonical_request = '\n'.join([
        'POST', '/', '', canonical_headers, signed_headers,
        hashlib.sha256(payload.encode('utf-8')).hexdigest(),
    ])
    scope = f'{day}/{SERVICE}/tc3_request'
    string_to_sign = '\n'.join([
        'TC3-HMAC-SHA256', str(timestamp), scope,
        hashlib.sha256(canonical_request.encode('utf-8')).hexdigest(),
    ])
    k_date = _sign(('TC3' + secret_key).encode('utf-8'), day)
    k_service = _sign(k_date, SERVICE)
    k_signing = _sign(k_service, 'tc3_request')
    signature = hmac.new(k_signing, string_to_sign.encode('utf-8'), hashlib.sha256).hexdigest()
    headers = {
        'Authorization': (f'TC3-HMAC-SHA256 Credential={secret_id}/{scope}, '
                          f'SignedHeaders={signed_headers}, Signature={signature}'),
        'Content-Type': content_type,
        'Host': HOST,
        'X-TC-Action': action,
        'X-TC-Timestamp': str(timestamp),
        'X-TC-Version': VERSION,
    }
    if region:
        headers['X-TC-Region'] = region
    return headers


def _call(action, params):
    payload = json.dumps(params, separators=(',', ':'))
    headers = build_headers(
        action, payload,
        os.getenv('TENCENTCLOUD_SECRET_ID'), os.getenv('TENCENTCLOUD_SECRET_KEY'),
        os.getenv('TENCENT_OCR_REGION', 'ap-guangzhou'), int(time.time()),
    )
    resp = requests.post(f'https://{HOST}/', data=payload.encode('utf-8'), headers=headers, timeout=TIMEOUT)
    body = resp.json().get('Response', {})
    if 'Error' in body:
        raise RuntimeError(f"{body['Error'].get('Code')}: {body['Error'].get('Message')}")
    return body


# ==================== 字段解析 ====================

def parse_date(value):
    """把 1990-01-02 / 1990.01.02 / 1990/1/2 / 19900102 / 1990年1月2日 / 02 JAN 1990 统一成 YYYY-MM-DD。"""
    s = (value or '').strip()
    if not s:
        return ''
    m = re.search(r'(19|20)(\d{2})\D{0,3}(\d{1,2})\D{0,3}(\d{1,2})', s)
    candidates = []
    if m:
        candidates.append((int(m.group(1) + m.group(2)), int(m.group(3)), int(m.group(4))))
    m = re.search(r'(\d{1,2})\s*([A-Za-z]{3})[A-Za-z]*\s*/?\s*((?:19|20)\d{2})', s)
    if m:
        months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
        mon = m.group(2).upper()
        if mon in months:
            candidates.append((int(m.group(3)), months.index(mon) + 1, int(m.group(1))))
    for y, mo, d in candidates:
        try:
            dt = date(y, mo, d)
        except ValueError:
            continue
        if date(1900, 1, 1) <= dt <= date.today():
            return dt.isoformat()
    return ''


def mrz_date(yymmdd):
    """MRZ 生日 YYMMDD：晚于今年的两位年份按 19xx 处理。"""
    if not re.fullmatch(r'\d{6}', yymmdd or ''):
        return ''
    yy, mm, dd = int(yymmdd[:2]), int(yymmdd[2:4]), int(yymmdd[4:])
    year = 2000 + yy if 2000 + yy <= date.today().year else 1900 + yy
    try:
        return date(year, mm, dd).isoformat()
    except ValueError:
        return ''


def parse_mrz(line1, line2):
    """解析护照（TD3）两行机读码，返回 dict；格式不对返回 {}。"""
    l1 = re.sub(r'\s', '', line1 or '').upper()
    l2 = re.sub(r'\s', '', line2 or '').upper()
    if len(l1) < 40 or len(l2) < 28 or not l1.startswith('P'):
        return {}
    names = l1[5:].split('<<', 1)
    surname = names[0].replace('<', ' ').strip()
    given = names[1].replace('<', ' ').strip() if len(names) > 1 else ''
    given = re.sub(r'\s+', ' ', given)
    return {
        'issuing_country': l1[2:5].replace('<', ''),
        'surname': surname,
        'given_name': given,
        'document_no': l2[0:9].replace('<', ''),
        'nationality': l2[10:13].replace('<', ''),
        'date_of_birth': mrz_date(l2[13:19]),
    }


def split_english_name(value):
    """'ZHANG, SAN' / 'ZHANG SAN' / 'CHAN TAI MAN' → (surname, given)。"""
    s = re.sub(r'\s+', ' ', (value or '').replace('，', ',')).strip().upper()
    if not s:
        return '', ''
    if ',' in s:
        a, b = s.split(',', 1)
        return a.strip(), b.strip()
    parts = s.split(' ', 1)
    return parts[0], (parts[1] if len(parts) > 1 else '')


COMPOUND_SURNAMES = {
    '欧阳', '司马', '上官', '诸葛', '东方', '皇甫', '尉迟', '公孙', '慕容', '长孙', '宇文',
    '司徒', '司空', '夏侯', '轩辕', '令狐', '钟离', '端木', '呼延', '南宫', '百里', '东郭',
    '西门', '独孤', '澹台', '公冶', '太史', '申屠', '闻人', '万俟', '濮阳', '淳于', '单于',
}


def split_chinese_name(name):
    """中文姓名拆成 (姓, 名)；识别常见复姓。"""
    name = re.sub(r'\s+', '', name or '')
    if len(name) >= 3 and name[:2] in COMPOUND_SURNAMES:
        return name[:2], name[2:]
    if len(name) >= 2:
        return name[0], name[1:]
    return name, ''


_ID_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
_ID_CHECK = '10X98765432'


def id_card_birth(id_no):
    """校验 18 位居民身份证号（含校验位），合法则返回出生日期 YYYY-MM-DD，否则返回 ''。"""
    s = (id_no or '').strip().upper()
    if not re.fullmatch(r'\d{17}[\dX]', s):
        return ''
    total = sum(int(c) * w for c, w in zip(s[:17], _ID_WEIGHTS))
    if _ID_CHECK[total % 11] != s[17]:
        return ''
    try:
        dt = date(int(s[6:10]), int(s[10:12]), int(s[12:14]))
    except ValueError:
        return ''
    if not date(1900, 1, 1) <= dt <= date.today():
        return ''
    return dt.isoformat()


def _clean_no(value):
    return re.sub(r'[^0-9A-Za-z]', '', value or '').upper()


def normalize(doc_type, resp):
    """把腾讯云各接口的返回统一成登记表字段。"""
    out = {'document_no': '', 'surname': '', 'given_name': '', 'name_cn': '',
           'date_of_birth': '', 'nationality': '', 'issuing_country': ''}

    if doc_type == 'passport':
        # 机读码最可靠：CodeSet 为第一行，CodeCrc 为第二行
        mrz = parse_mrz(resp.get('CodeSet'), resp.get('CodeCrc')) or parse_mrz(resp.get('CodeCrc'), resp.get('CodeSet'))
        info = (resp.get('PassportRecognizeInfos') or {}) if isinstance(resp.get('PassportRecognizeInfos'), dict) else {}
        out['document_no'] = mrz.get('document_no') or _clean_no(info.get('PassportID') or resp.get('ID'))
        out['surname'] = mrz.get('surname') or (info.get('Surname') or resp.get('Surname') or '').strip().upper()
        out['given_name'] = mrz.get('given_name') or (info.get('GivenName') or resp.get('GivenName') or '').strip().upper()
        if not out['surname'] and resp.get('Name'):
            out['surname'], out['given_name'] = split_english_name(resp.get('Name'))
        out['date_of_birth'] = mrz.get('date_of_birth') or parse_date(info.get('DateOfBirth') or resp.get('DateOfBirth'))
        out['nationality'] = (mrz.get('nationality') or info.get('Nationality') or resp.get('Nationality') or '').strip().upper()[:3]
        out['issuing_country'] = (mrz.get('issuing_country') or info.get('IssuingCountry') or resp.get('IssuingCountry') or '').strip().upper()[:3]

    elif doc_type in ('hkmo', 'taiwan'):
        out['document_no'] = _clean_no(resp.get('Number'))
        out['name_cn'] = re.sub(r'\s+', '', resp.get('Name') or '')
        out['surname'], out['given_name'] = split_english_name(resp.get('EnglishName'))
        out['date_of_birth'] = parse_date(resp.get('Birthday'))

    elif doc_type == 'idcard':
        out['document_no'] = _clean_no(resp.get('IdNum'))
        out['name_cn'] = re.sub(r'\s+', '', resp.get('Name') or '')
        out['surname'], out['given_name'] = split_chinese_name(out['name_cn'])
        out['date_of_birth'] = id_card_birth(out['document_no']) or parse_date(resp.get('Birth'))
        out['nationality'] = 'CHN'

    return out


def recognize(doc_type, image_bytes):
    """识别证件照片，返回统一字段 dict；未配置、超时或识别失败返回 None。"""
    action = ACTIONS.get(doc_type)
    if not action or not is_enabled() or not image_bytes:
        return None
    if not _reserve_quota(action):
        return None
    params = {'ImageBase64': base64.b64encode(image_bytes).decode('ascii')}
    if doc_type == 'idcard':
        params['CardSide'] = 'FRONT'
    try:
        resp = _call(action, params)
        result = normalize(doc_type, resp)
    except Exception as e:  # 网络 / 签名 / 识别失败都不影响上传
        current_app.logger.warning(f'[ocr] {action} failed: {e}')
        return None
    if not any(result[k] for k in ('document_no', 'surname', 'name_cn')):
        return None
    return result
