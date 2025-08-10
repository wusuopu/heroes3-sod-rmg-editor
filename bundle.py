#!/usr/bin/env python
# encoding: utf-8

import os


BASE_DIR = os.path.realpath(os.path.join(__file__, '..', 'statics'))
CSS_DIR = os.path.join(BASE_DIR, 'css')
JS_DIR = os.path.join(BASE_DIR, 'js')



def bundle_assets():
    vendor_css_files = [
        'element-plus.css',
    ]
    with open(os.path.join(CSS_DIR, 'bundle.css'), 'w') as out:
        for f in vendor_css_files:
            print('concat %s' % (f))
            with open(os.path.join(BASE_DIR, 'vendor', 'css', f), 'r') as fp:
                out.write(fp.read())
                out.write('\n\n/*==========*/\n')

        with open(os.path.join(CSS_DIR, 'main.css'), 'r') as fp:
            out.write(fp.read())
            out.write('\n\n/*==========*/\n')

    vendor_js_files = [
        'jquery-3.7.1.js',
        'vue.global.prod.js',
        'vue-router.global.prod.js',
        'lodash-4.17.21.js',
        'tailwindcss-3.4.5.js',
        'element-plus.js',
        'element-plus-icon.js',
        'axios.min.js',
        'vis-network.min.js',
    ]
    with open(os.path.join(JS_DIR, 'bundle.js'), 'w') as out:
        for f in vendor_js_files:
            print('concat %s' % (f))
            with open(os.path.join(BASE_DIR, 'vendor', 'js', f), 'r') as fp:
                out.write(fp.read())
                out.write('\n\n//==========\n')

        with open(os.path.join(JS_DIR, 'main.js'), 'r') as fp:
            out.write(fp.read())
            out.write('\n\n//==========\n')


def main():
    bundle_assets()

if __name__ == '__main__':
    main()
