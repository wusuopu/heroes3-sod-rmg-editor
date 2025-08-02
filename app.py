#!/usr/bin/env python
# encoding: utf-8

import json
import os
import time
import bottle

DEBUG = bool(os.environ.get('DEBUG'))
bottle.debug(DEBUG)

VERSION = '20250801'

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
    folder = os.path.realpath(os.path.join(__file__, '..', 'statics', 'templates'))
    files = os.listdir(folder)
    results = {}

    for f in files:
        if f.endswith('.js') or f.endswith('.html'):
            with open(os.path.join(folder, f)) as fp:
                content = fp.read()
            if f.endswith('.js') and content.startswith('export default'):
                content = content[15:]
            results[f] = content

    return render_json(results)

if __name__ == '__main__':
    print('start with debug:', DEBUG)
    bottle.run(host='0.0.0.0', port='8080', debug=True, reloader=DEBUG)
