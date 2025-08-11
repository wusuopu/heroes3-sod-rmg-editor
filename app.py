#!/usr/bin/env python
# encoding: utf-8

import json
import os
import time
import bottle
import traceback
import rmg

BASE_DIR = os.path.realpath(os.path.join(__file__, '..'))
DEBUG = bool(os.environ.get('DEBUG'))
bottle.debug(DEBUG)

VERSION = '20250811'

CONFIG = {}

def init_config():
    try:
        with open(os.path.join(BASE_DIR, 'config.json'), 'r') as fp:
            config = json.load(fp)
    except Exception:
        config = {}
    global CONFIG
    CONFIG = config
    if not CONFIG.get('cwd'):
        CONFIG['cwd'] = os.path.join(BASE_DIR, '地图模板')

def render_json(data, status=200):
    bottle.response.status = status
    bottle.response.content_type = 'application/json'
    return json.dumps(data)

@bottle.route('/')
def index():
    roundKey = time.time() if DEBUG else VERSION
    return bottle.template('index', **{'DEBUG': DEBUG, 'roundKey': roundKey, 'VERSION': VERSION})

@bottle.route('/statics/<path:path>')
def callback(path):
    return bottle.static_file(path, root='./statics')

@bottle.route('/api/v1/templates')
def list_templates():
    folder = os.path.join(BASE_DIR, 'statics', 'templates')
    files = os.listdir(folder)
    files.sort()
    results = {}

    for f in files:
        if f.endswith('.js') or f.endswith('.html'):
            with open(os.path.join(folder, f), 'r', encoding='utf-8') as fp:
                content = fp.read()
            if f.endswith('.js') and content.startswith('export default'):
                content = content[15:]
            results[f] = content

    return render_json(results)

@bottle.route('/api/v1/cwd', method="PUT")
def change_pwd():
    cwd = bottle.request.json['cwd']
    if not os.path.isdir(cwd):
        return render_json({'errors': '目录 %s 不存在' % (cwd)}, 400)

    CONFIG['cwd'] = cwd
    with open(os.path.join(BASE_DIR, 'config.json'), 'w') as fp:
        json.dump(CONFIG, fp)
    return render_json({})

@bottle.route('/api/v1/rmg', method="GET")
def list_rmg():
    results = {
        "cwd": CONFIG.get("cwd", ""),
        "files": [],
    }

    if os.path.exists(results['cwd']):
        files = os.listdir(results['cwd'])
        files.sort()
        for f in files:
            if os.path.exists(os.path.join(results['cwd'], f, 'rmg.txt')):
                results['files'].append(f)

    return render_json(results)

@bottle.route('/api/v1/rmg/open', method="POST")
def open_rmg():
    filename = os.path.join(bottle.request.json['cwd'], bottle.request.json['name'], 'rmg.txt')
    if not os.path.exists(filename):
        return render_json({'errors': '文件 %s 不存在' % (filename)}, 400)

    try:
        with open(filename, 'r', encoding='utf-8') as fp:
            content = fp.read()
    except UnicodeDecodeError:
        with open(filename, 'r', encoding='gbk') as fp:
            content = fp.read()

    try:
        data = rmg.parse_rmg(content)
    except Exception as e:
        traceback.print_exc()
        return render_json({'errors': '文件 %s 不是有效的模板' % (filename)}, 500)

    return render_json({
        'cwd': bottle.request.json['cwd'],
        'name': bottle.request.json['name'],
        'data': data,
    })

@bottle.route('/api/v1/rmg/save', method="POST")
def save_rmg():
    folder = os.path.join(bottle.request.json['cwd'], bottle.request.json['name'])
    if not os.path.exists(folder):
        os.makedirs(folder)

    filename = os.path.join(folder, 'rmg.txt')

    try:
        content = rmg.dump_rmg(bottle.request.json['data'])
    except Exception as e:
        traceback.print_exc()
        return render_json({'errors': '不是有效的模板数据'}, 500)

    try:
        with open(filename, "w", encoding='gbk') as fp:
            fp.write(content)
    except Exception as e:
        traceback.print_exc()
        return render_json({'errors': '保存文件 %s 失败' % (filename)}, 500)

    return render_json({
        'cwd': bottle.request.json['cwd'],
        'name': bottle.request.json['name'],
    })

if __name__ == '__main__':
    init_config()
    print('start with debug:', DEBUG)
    bottle.run(host='0.0.0.0', port='8080', debug=True, reloader=DEBUG)
