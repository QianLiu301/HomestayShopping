"""
入住登记 / 入住指南的短链接

小程序房源 ID 有 32 位，登记链接里还带着中文房名，复制出来很长。
这里给每套房分配一个 5 位短码（如 K7M3P），链接变成 shanghai-tour-guide.com/c/K7M3P。
短码随机生成，不连续，客人改几个字母也找不到别的房子。
"""
import re
import secrets
from flask import request
from sqlalchemy.exc import IntegrityError
from app.api import api_bp
from app.models import StayLink
from app import db, limiter
from app.utils import success_response, error_response, admin_required

# 去掉容易看错的 0/O、1/I/L
ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
CODE_LEN = 5
ID_RE = re.compile(r'^[A-Za-z0-9_-]{1,64}$')
CODE_RE = re.compile(r'^[A-Za-z0-9]{4,8}$')
MAX_BATCH = 500


def _new_code():
    return ''.join(secrets.choice(ALPHABET) for _ in range(CODE_LEN))


def _clean_name(value):
    return (value or '').strip()[:100] if isinstance(value, str) else ''


def _get_or_create(homestay_id, name):
    """已有短码直接返回（房名有变化时顺便更新）；没有就新建一个"""
    link = StayLink.query.filter_by(homestay_id=homestay_id).first()
    if link:
        if name and link.homestay_name != name:
            link.homestay_name = name
        return link
    for _ in range(10):
        code = _new_code()
        if not db.session.get(StayLink, code):
            link = StayLink(code=code, homestay_id=homestay_id, homestay_name=name)
            db.session.add(link)
            db.session.flush()
            return link
    raise RuntimeError('no free short code')


@api_bp.route('/admin/stay-links', methods=['POST'])
@admin_required
def admin_stay_links():
    """后台"入住指南"页：一次给多套房取短码。body: {items: [{id, name}]} → {房源ID: 短码}"""
    items = (request.get_json(silent=True) or {}).get('items')
    if not isinstance(items, list) or len(items) > MAX_BATCH:
        return error_response('items 格式不正确')
    result = {}
    try:
        for item in items:
            hid = item.get('id') if isinstance(item, dict) else None
            if not isinstance(hid, str) or not ID_RE.match(hid):
                continue
            result[hid] = _get_or_create(hid, _clean_name(item.get('name'))).code
        db.session.commit()
    except IntegrityError:
        # 两个人同时打开页面、给同一套房建短码时可能撞上：回滚后再取一次
        db.session.rollback()
        return admin_stay_links()
    return success_response(result)


@api_bp.route('/stay-links/<code>', methods=['GET'])
@limiter.limit("60 per minute")
def get_stay_link(code):
    """客人打开短链接时，换成房源 ID 和房名"""
    if not CODE_RE.match(code or ''):
        return error_response('链接无效', 404)
    link = db.session.get(StayLink, code.upper())
    if not link:
        return error_response('链接无效', 404)
    return success_response(link.to_dict())
