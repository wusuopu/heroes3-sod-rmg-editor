#!/usr/bin/env python
# encoding: utf-8

import gzip
import os
import sys
import struct

FORMAT_IDENTIFERS = {
    0x0E: '埃拉西亞的光復',
    0x15: '末日之刃',
    0x1C: '死亡阴影',
}

SIZES = {
    36: '小',       # 1
    72: '中',       # 4
    108: '大',      # 9
    144: '特大',    # 16
}

DIFFICULTY_LEVELS = {
    0: '简单',
    1: '普通',
    2: '困难',
    3: '专家',
    4: '不可能',
}

def bytes_to_int(b, size=4, unsigned=True):
    """
    将字节转为整数
    """
    # char
    f = '<B' if unsigned else 'b'
    if size == 8:       # long long
        f = '<Q' if unsigned else 'q'
    if size == 4:       # int
        f = '<I' if unsigned else 'i'
    if size == 2:       # short
        f = '<H' if unsigned else 'h'
    return struct.unpack(f, b)[0]


def parse_map(filename):
    with gzip.open(filename, 'rb') as fp:
        data = fp.read()

    identify = bytes_to_int(data[0:4])

    cursor = 10

    name_length = bytes_to_int(data[cursor:cursor+4])
    cursor += 4

    name_content = data[cursor:cursor+name_length]
    cursor += name_length
    try:
        name = name_content.decode('utf8')
    except Exception:
        name = name_content.decode('gbk')

    desc_length = bytes_to_int(data[cursor:cursor+4])
    cursor += 4

    desc_content = data[cursor:cursor+desc_length]
    cursor += desc_length
    try:
        desc = desc_content.decode('utf8')
    except Exception:
        desc = desc_content.decode('gbk')

    difficulty = data[cursor]
    cursor += 1



    ret = {
        '地图版本': FORMAT_IDENTIFERS.get(identify, '未知'),
        '是否包含英雄': '是' if data[4] else '否',
        '尺寸': SIZES.get(bytes_to_int(data[5:9]), '未知'),
        '层数': '双层' if data[9] else '单层',
        '地图名称': name,
        '地图描述': desc,
        '难度等级': DIFFICULTY_LEVELS.get(difficulty, '未知'),
    }

    return ret


def main():
    if len(sys.argv) < 2:
        print("Usage: %s <file|folder>" % (sys.argv[0]))
        return


    if not os.path.exists(sys.argv[1]):
        print("文件 %s 不存在" % (sys.argv[0]))
        return

    files = []
    if os.path.isdir(sys.argv[1]):
        for f in os.listdir(sys.argv[1]):
            if not f.endswith('.h3m'):
                continue

            files.append(os.path.join(sys.argv[1], f))
    elif sys.argv[1].endswith('.h3m'):
        files.append(sys.argv[1])


    for filename in files:
        ret = parse_map(filename)
        print('文件: %s' % (filename))
        for key in ret:
            print("%s: %s" % (key, ret[key]))

        print("")

if __name__ == '__main__':
    main()
