"""
入住登记 / 入住指南的短链接

小程序房源 ID 有 32 位，登记链接里还带着中文房名，复制出来很长。
现在每套房用房名拼音做链接：shanghai-tour-guide.com/hongqiang（登记）、/g/hongqiang（指南）。
旧的 /c/hongqiang 登记链接也能打开。
拼音重复的房源后面加数字（静安 jingan、景安 jingan2），后台可以手动改。
第一版发出去的随机短码链接（/c/K7M3P）继续可用。
"""
import re
import secrets
import hashlib
from datetime import datetime, timedelta
import jwt
from flask import request, current_app
from pypinyin import lazy_pinyin
from sqlalchemy.exc import IntegrityError
from app.api import api_bp
from app.models import StayLink, Setting
from app import db, limiter, bcrypt
from app.utils import success_response, error_response, admin_required

# 随机短码：去掉容易看错的 0/O、1/I/L
ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
CODE_LEN = 5
ID_RE = re.compile(r'^[A-Za-z0-9_-]{1,64}$')
LOOKUP_RE = re.compile(r'^[A-Za-z0-9-]{2,40}$')
SLUG_RE = re.compile(r'^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$')
MAX_BATCH = 500

# 登记链接是 shanghai-tour-guide.com/<拼音>，不能和网站自己的页面、静态文件夹同名
# 网站以后加新页面时，把页面名加到这里
RESERVED = {
    'c', 'g', 'shop', 'product', 'cart', 'tickets', 'ticket-checkout', 'ticket-order-result',
    'ticket-order-query', 'guides', 'transfer', 'checkout', 'order-result', 'order-query',
    'stay', 'checkin', 'privacy', 'terms', 'api', 'assets', 'admin', 'static', 'uploads',
    'images', 'about', 'contact', 'faq', 'help', 'login', 'logout', 'register', 'search',
    'home', 'index', 'orders', 'order', 'account', 'user', 'pay', 'payment', 'blog', 'news',
}

# 自动转换会读错的多音字房名，手动指定拼音
PINYIN_OVERRIDES = {
    '长忆': 'changyi',
    '重华': 'chonghua',
}
# 拼音重复时指定谁带 2（其余重复的按先后自动加 2、3…）
SLUG_OVERRIDES = {
    '景安': 'jingan2',
    '沐光': 'muguang2',
    '拾光': 'shiguang2',
}


def _new_code():
    return ''.join(secrets.choice(ALPHABET) for _ in range(CODE_LEN))


def _clean_name(value):
    return (value or '').strip()[:100] if isinstance(value, str) else ''


def name_to_slug(name):
    """房名转拼音：红墙 → hongqiang；没有汉字和字母时返回空字符串"""
    name = _clean_name(name)
    if name in PINYIN_OVERRIDES:
        return PINYIN_OVERRIDES[name]
    s = ''.join(lazy_pinyin(name)).lower()
    return re.sub(r'[^a-z0-9]', '', s)[:36]


def _slug_taken(slug, homestay_id):
    if slug in RESERVED:
        return True
    other = StayLink.query.filter_by(slug=slug).first()
    return other is not None and other.homestay_id != homestay_id


def _free_slug(name, homestay_id):
    """取一个没人用的拼音：先看手动指定的，再用拼音，重复就加 2、3…"""
    preferred = SLUG_OVERRIDES.get(_clean_name(name))
    if preferred and not _slug_taken(preferred, homestay_id):
        return preferred
    base = name_to_slug(name) or 'stay'
    if not _slug_taken(base, homestay_id):
        return base
    for n in range(2, 100):
        if not _slug_taken(f'{base}{n}', homestay_id):
            return f'{base}{n}'
    return None


def _get_or_create(homestay_id, name):
    """已有的直接返回（拼音一旦生成就不变，改房名也不影响已发出的链接）；没有就新建"""
    link = StayLink.query.filter_by(homestay_id=homestay_id).first()
    if not link:
        for _ in range(10):
            code = _new_code()
            if not db.session.get(StayLink, code):
                link = StayLink(code=code, homestay_id=homestay_id, homestay_name=name)
                db.session.add(link)
                break
        else:
            raise RuntimeError('no free short code')
    if name and link.homestay_name != name:
        link.homestay_name = name
    if not link.slug:
        link.slug = _free_slug(name or link.homestay_name, homestay_id)
    db.session.flush()
    return link


def _link_text(link):
    return link.slug or link.code


@api_bp.route('/admin/stay-links', methods=['POST'])
@admin_required
def admin_stay_links():
    """后台"入住指南"页：一次给多套房取链接。body: {items: [{id, name}]} → {房源ID: 拼音}"""
    items = (request.get_json(silent=True) or {}).get('items')
    if not isinstance(items, list) or len(items) > MAX_BATCH:
        return error_response('items 格式不正确')
    # 有手动指定拼音的房名先处理，保证静安拿到 jingan、景安拿到 jingan2
    items = sorted(
        (i for i in items if isinstance(i, dict)),
        key=lambda i: 0 if _clean_name(i.get('name')) in SLUG_OVERRIDES else 1,
    )
    result = {}
    try:
        for item in items:
            hid = item.get('id')
            if not isinstance(hid, str) or not ID_RE.match(hid):
                continue
            result[hid] = _link_text(_get_or_create(hid, _clean_name(item.get('name'))))
        db.session.commit()
    except IntegrityError:
        # 两个人同时打开页面、给同一套房建链接时可能撞上：回滚后再取一次
        db.session.rollback()
        return admin_stay_links()
    return success_response(result)


@api_bp.route('/admin/stay-links/<homestay_id>', methods=['PUT'])
@admin_required
def admin_update_stay_link(homestay_id):
    """后台手动改某套房的链接拼音。改了以后，旧拼音的链接就打不开了"""
    if not ID_RE.match(homestay_id or ''):
        return error_response('房源 ID 无效')
    slug = ((request.get_json(silent=True) or {}).get('slug') or '').strip().lower()
    if not SLUG_RE.match(slug):
        return error_response('只能用小写字母、数字和 -，2–40 位')
    link = StayLink.query.filter_by(homestay_id=homestay_id).first()
    if not link:
        return error_response('请先刷新页面，生成链接后再修改', 404)
    if slug in RESERVED:
        return error_response(f'{slug} 是网站页面的名字，不能用')
    if _slug_taken(slug, homestay_id):
        return error_response(f'{slug} 已被其他房源使用')
    # 不能和别的房源的随机短码撞上
    clash = db.session.get(StayLink, slug.upper())
    if clash and clash.homestay_id != homestay_id:
        return error_response(f'{slug} 已被其他房源使用')
    link.slug = slug
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return error_response(f'{slug} 已被其他房源使用')
    return success_response({'slug': slug})


@api_bp.route('/stay-links/<code>', methods=['GET'])
@limiter.limit("60 per minute")
def get_stay_link(code):
    """客人打开短链接时，换成房源 ID 和房名：先按拼音找，再按第一版的随机短码找"""
    if not LOOKUP_RE.match(code or ''):
        return error_response('链接无效', 404)
    link = StayLink.query.filter_by(slug=code.lower()).first()
    if not link and len(code) <= 8:
        link = db.session.get(StayLink, code.upper())
    if not link:
        return error_response('链接无效', 404)
    return success_response(link.to_dict())


# ---------------------------------------------------------------------------
# 带密码的房源列表页 shanghai-tour-guide.com/g（给员工、保洁用）
# 密码在后台"入住指南"页设置，只存 bcrypt 哈希；输对后发一个 30 天的令牌。
# 令牌用单独的密钥签名，不能拿去当后台登录令牌用；改密码后旧令牌全部失效。
# ---------------------------------------------------------------------------
LIST_PW_KEY = 'stay_list_password_hash'
LIST_TOKEN_DAYS = 30


def _list_secret():
    return current_app.config['JWT_SECRET_KEY'] + ':stay-list'


def _pw_version(pw_hash):
    return hashlib.sha256(pw_hash.encode()).hexdigest()[:16]


def _list_token_ok(token):
    pw_hash = Setting.get_value(LIST_PW_KEY)
    if not token or not pw_hash:
        return False
    try:
        payload = jwt.decode(token, _list_secret(), algorithms=['HS256'])
    except jwt.InvalidTokenError:
        return False
    return payload.get('typ') == 'stay_list' and payload.get('v') == _pw_version(pw_hash)


@api_bp.route('/admin/stay-list-password', methods=['GET'])
@admin_required
def admin_get_stay_list_password():
    return success_response({'is_set': bool(Setting.get_value(LIST_PW_KEY))})


@api_bp.route('/admin/stay-list-password', methods=['PUT'])
@admin_required
def admin_set_stay_list_password():
    password = (request.get_json(silent=True) or {}).get('password') or ''
    if not isinstance(password, str) or not (4 <= len(password) <= 64):
        return error_response('密码需要 4–64 位')
    pw_hash = bcrypt.generate_password_hash(password).decode('utf-8')
    row = Setting.query.filter_by(key=LIST_PW_KEY).first()
    if row:
        row.value = pw_hash
    else:
        db.session.add(Setting(key=LIST_PW_KEY, value=pw_hash, description='房源列表页 /g 的访问密码（bcrypt）'))
    db.session.commit()
    return success_response({'is_set': True})


@api_bp.route('/stay-list/login', methods=['POST'])
@limiter.limit("10 per minute")
def stay_list_login():
    password = (request.get_json(silent=True) or {}).get('password') or ''
    pw_hash = Setting.get_value(LIST_PW_KEY)
    if not pw_hash:
        return error_response('列表页还没有设置密码', 403)
    if not isinstance(password, str) or not bcrypt.check_password_hash(pw_hash, password):
        return error_response('密码错误', 401)
    token = jwt.encode({
        'typ': 'stay_list',
        'v': _pw_version(pw_hash),
        'exp': datetime.utcnow() + timedelta(days=LIST_TOKEN_DAYS),
    }, _list_secret(), algorithm='HS256')
    return success_response({'token': token, 'days': LIST_TOKEN_DAYS})


@api_bp.route('/stay-list/links', methods=['GET'])
@limiter.limit("30 per minute")
def stay_list_links():
    """列表页用：所有房源的链接名 {房源ID: 拼音}。需要先输密码"""
    auth = request.headers.get('Authorization', '')
    token = auth[7:] if auth.startswith('Bearer ') else ''
    if not _list_token_ok(token):
        return error_response('请重新输入密码', 401)
    rows = StayLink.query.with_entities(StayLink.homestay_id, StayLink.slug, StayLink.code).all()
    return success_response({hid: (slug or code) for hid, slug, code in rows})
