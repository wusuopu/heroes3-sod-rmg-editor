#!/usr/bin/env python
# encoding: utf-8

import csv
import sys
import json
import time
import io

MAX_COLUMNS = 85      # 最多85列


def _convert2int(obj, key):
    val = obj.get(key, '').strip()
    if val:
        obj[key] = int(val)

def parse_rmg(content):
    fp = io.StringIO(content)
    reader = csv.reader(fp, delimiter='\t', quotechar='"')

    rows = []
    for row in reader:
        rows.append(row)

    results = {
        'Map': {
            rows[2][0]: rows[3][0],
            rows[2][1]: int(rows[3][1]),
            rows[2][2]: int(rows[3][2]),
        },
        'Zones': [],                # 总共73列
        'Connections': [],          # 总共9列
    }

    # Zone 从4列开始，下标为3
    col = 3
    zoneCols = 73
    connectionCols = 9

    # 将第二的 header 补全
    lastKey = ''
    i = col
    while i < MAX_COLUMNS:
        value = rows[1][i].strip()
        if value and lastKey != value:
            lastKey = value
        if not value:
            rows[1][i] = lastKey

        i += 1

    # 数据从第4行开始，下标为3
    lineno = 3
    while lineno < len(rows):
        row = rows[lineno]

        if len(row) < MAX_COLUMNS:
            lineno += 1
            continue

        if lineno > 3 and row[0]:
            # 该文件包含多个模板，只解析第一个
            results['isMultiple'] = True
            break

        # 3 ~ (3+73) 为 zone 数据
        zone = {
            'Id': row[col].strip(),
        }
        colno = col + 1
        while colno < (col + zoneCols - 9):
            category = rows[1][colno]
            field = rows[2][colno]
            if category not in zone:
                zone[category] = {}
            zone[category][field] = row[colno]

            colno += 1
        n = 0
        zone['Treasure'] = []
        while n < 3:
            # 最后重复3次 Low	High	Density
            low = row[colno + (n * 3 + 0)]
            high = row[colno + (n * 3 + 1)]
            density = row[colno + (n * 3 + 2)]
            zone['Treasure'].append({
                'Low': int(low) if low else 0,
                'High': int(high) if high else 0,
                'Density': int(density) if density else 0,
            })
            n += 1

        # Zones 与 Connections 的个数可能会不一样
        if zone['Id']:
            _convert2int(zone['Type'], 'Base Size')

            _convert2int(zone['Restrictions'], 'Minimum human positions')
            _convert2int(zone['Restrictions'], 'Maximum human positions')
            _convert2int(zone['Restrictions'], 'Minimum total positions')
            _convert2int(zone['Restrictions'], 'Maximum total positions')

            for key in zone['Player towns']:
                _convert2int(zone['Player towns'], key)

            for key in zone['Neutral towns']:
                if zone['Neutral towns'][key] and zone['Neutral towns'][key] != 'x':
                    _convert2int(zone['Neutral towns'], key)

            for key in zone['Minimum mines']:
                _convert2int(zone['Minimum mines'], key)

            results['Zones'].append(zone)

        connection = {}
        colno = col + zoneCols
        while colno < (col + zoneCols + connectionCols):
            category = rows[1][colno]
            field = rows[2][colno]
            if category not in connection:
                connection[category] = {}
            connection[category][field] = row[colno]

            colno += 1

        # Zones 与 Connections 的个数可能会不一样
        if 'Zones' in connection and connection['Zones'].get('Zone 1') and connection['Zones'].get('Zone 2'):
            _convert2int(connection['Zones'], 'Value')

            _convert2int(connection['Restrictions'], 'Minimum human positions')
            _convert2int(connection['Restrictions'], 'Maximum human positions')
            _convert2int(connection['Restrictions'], 'Minimum total positions')
            _convert2int(connection['Restrictions'], 'Maximum total positions')

            results['Connections'].append(connection)


        lineno += 1

    return results


def dump_zone_item(item):
    if not item or not item.get('Id'):
        zoneCols = 73
        return [''] * zoneCols

    zoneFields = {
        'Type': ['human start', 'computer start', 'Treasure', 'Junction', 'Base Size'],
        'Restrictions': ['Minimum human positions', 'Maximum human positions', 'Minimum total positions', 'Maximum total positions'],
        'Player towns': ['Ownership', 'Minimum towns', 'Minimum castles', 'Town Density', 'Castle Density'],
        'Neutral towns': ['Minimum towns', 'Minimum castles', 'Town Density', 'Castle Density', 'Towns are of same type'],
        'Town types': ['Castle', 'Rampart', 'Tower', 'Inferno', 'Necropolis', 'Dungeon', 'Stronghold', 'Fortress', 'Elemental'],
        'Minimum mines': ['Wood', 'Mercury', 'Ore', 'Sulfur', 'Crystal', 'Gems', 'Gold'],
        'Mine Density': ['Wood', 'Mercury', 'Ore', 'Sulfur', 'Crystal', 'Gems', 'Gold'],
        'Terrain': ['Match to town', 'Dirt', 'Sand', 'Grass', 'Snow', 'Swamp', 'Rough', 'Cave', 'Lava'],
        'Monsters': ['Strength', 'Match to town', 'Neutral', 'Castle', 'Rampart', 'Tower', 'Inferno', 'Necropolis', 'Dungeon', 'Stronghold', 'Fortress', 'Forge'],
        'Treasure': ['Low', 'High', 'Density', 'Low', 'High', 'Density', 'Low', 'High', 'Density'],
    }
    zoneCategories = [
        'Type',
        'Restrictions',
        'Player towns',
        'Neutral towns',
        'Town types',
        'Minimum mines',
        'Mine Density',
        'Terrain',
        'Monsters',
        'Treasure'
    ]

    results = [item['Id']]
    for category in zoneCategories:
        if category == 'Treasure':
            # 最后重复3次 Low	High	Density
            i = 0
            while i < 3:
                for f in ['Low', 'High', 'Density']:
                    results.append(item[category][i][f])

                i += 1
        else:
            fields = zoneFields[category]
            for f in fields:
                results.append(item[category].get(f, ''))

    return results


def dump_connection_item(item):
    if not item or not item.get('Zones'):
        connectionCols = 9
        return [''] * connectionCols

    results = []
    connectionFields = {
        'Zones': ['Zone 1', 'Zone 2', 'Value', 'Wide', 'Border Guard'],
        'Restrictions': ['Minimum human positions', 'Maximum human positions', 'Minimum total positions', 'Maximum total positions'],
    }
    connectionCategories = [ "Zones", "Restrictions" ]
    for category in connectionCategories:
        fields = connectionFields[category]
        for f in fields:
            results.append(item[category].get(f, ''))
    return results


def dump_rmg(data):
    fp = io.StringIO('')
    writer = csv.writer(fp, delimiter='\t', quotechar='"')

    headers = [
        ['Map', '', '', 'Zone', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', 'Connections', '', '', '', '', '', '', '', ''],
        ['', '', '', '', 'Type', '', '', '', '', 'Restrictions', '', '', '', 'Player towns', '', '', '', '', 'Neutral towns', '', '', '', '', 'Town types', '', '', '', '', '', '', '', '', 'Minimum mines', '', '', '', '', '', '', 'Mine Density', '', '', '', '', '', '', 'Terrain', '', '', '', '', '', '', '', '', 'Monsters', '', '', '', '', '', '', '', '', '', '', '', 'Treasure', '', '', '', '', '', '', '', '', 'Zones', '', '', '', '', 'Restrictions', '', '', ''],
        ['Name', 'Minimum Size', 'Maximum Size', 'Id', 'human start', 'computer start', 'Treasure', 'Junction', 'Base Size', 'Minimum human positions', 'Maximum human positions', 'Minimum total positions', 'Maximum total positions', 'Ownership', 'Minimum towns', 'Minimum castles', 'Town Density', 'Castle Density', 'Minimum towns', 'Minimum castles', 'Town Density', 'Castle Density', 'Towns are of same type', 'Castle', 'Rampart', 'Tower', 'Inferno', 'Necropolis', 'Dungeon', 'Stronghold', 'Fortress', 'Elemental', 'Wood', 'Mercury', 'Ore', 'Sulfur', 'Crystal', 'Gems', 'Gold', 'Wood', 'Mercury', 'Ore', 'Sulfur', 'Crystal', 'Gems', 'Gold', 'Match to town', 'Dirt', 'Sand', 'Grass', 'Snow', 'Swamp', 'Rough', 'Cave', 'Lava', 'Strength', 'Match to town', 'Neutral', 'Castle', 'Rampart', 'Tower', 'Inferno', 'Necropolis', 'Dungeon', 'Stronghold', 'Fortress', 'Forge', 'Low', 'High', 'Density', 'Low', 'High', 'Density', 'Low', 'High', 'Density', 'Zone 1', 'Zone 2', 'Value', 'Wide', 'Border Guard', 'Minimum human positions', 'Maximum human positions', 'Minimum total positions', 'Maximum total positions'],
    ]

    writer.writerows(headers)

    # Zones 与 Connections 的个数可能会不一样
    recordCount = max(len(data['Zones']), len(data['Connections']))
    lineno = 0
    while lineno < recordCount:
        if lineno < len(data['Zones']):
            zone = data['Zones'][lineno]
        else:
            zone = None
        if lineno < len(data['Connections']):
            connection = data['Connections'][lineno]
        else:
            connection = None

        if lineno == 0:
            prefix = [data['Map']['Name'], data['Map']['Minimum Size'], data['Map']['Maximum Size']]
        else:
            prefix = [''] * 3

        ret1 = dump_zone_item(zone)
        ret2 = dump_connection_item(connection)
        writer.writerow(prefix + ret1 + ret2)

        lineno += 1

    fp.seek(0)
    return fp.read()


def convert_rmg_to_json(filename):
    with open(filename, 'r') as fp:
        content = fp.read()

    data = parse_rmg(content)
    output = "rmg-%d.json" % (time.time())
    with open(output, "w") as fp:
        json.dump(data, fp, indent=2)
    print("保存到文件 %s" % (output))


def convert_json_to_rmg(filename):
    with open(filename, 'r') as fp:
        data = json.load(fp)

    content = dump_rmg(data)
    output = "rmg-%d.txt" % (time.time())
    with open(output, "w") as fp:
        fp.write(content)
    print("保存到文件 %s" % (output))


def main():
    if len(sys.argv) < 2:
        print("用法: %s <input_file>" % (sys.argv[0]))
        return

    filename = sys.argv[1]
    if filename.endswith('.txt'):
        convert_rmg_to_json(filename)
    elif filename.endswith('.json'):
        convert_json_to_rmg(filename)


if __name__ == '__main__':
    main()
