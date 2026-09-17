"""Trace the normalized masks prepared by Trace-MilitaryIcons.ps1."""
import copy
import json
from importlib.metadata import version
from pathlib import Path
from xml.etree import ElementTree as ET

import vtracer

REPO = Path(__file__).resolve().parents[2]
ROOT = REPO / 'assets/icons/military/v1'
OUTPUT = ROOT / 'svg'
NAMESPACE = 'http://www.w3.org/2000/svg'
ET.register_namespace('', NAMESPACE)


def tag(name):
    return f'{{{NAMESPACE}}}{name}'


def add_preview_icon(preview, vector, index, label):
    x = (index % 6) * 240
    y = (index // 6) * 160
    tile = copy.deepcopy(vector)
    tile.attrib.update(x=str(x + 10), y=str(y + 5), width='220', height='115',
                       preserveAspectRatio='xMidYMid meet')
    preview.append(tile)
    ET.SubElement(preview, tag('text'), {
        'x': str(x + 10), 'y': str(y + 140), 'font-size': '13',
        'font-family': 'sans-serif', 'fill': 'black',
    }).text = label
    ET.SubElement(preview, tag('rect'), {
        'x': str(x), 'y': str(y), 'width': '240', 'height': '160',
        'fill': 'none', 'stroke': '#dddddd',
    })


def main():
    if version('vtracer') != '1.0.0a4':
        raise RuntimeError('Use the pinned asset-build dependency vtracer==1.0.0a4')
    catalog = json.loads((ROOT / 'manifest.json').read_text(encoding='utf-8-sig'))
    config = vtracer.Config(mode='spline', filter_speckle=1,
                           length_threshold=2.0, path_precision=3)
    config.palette = ['#000000', '#ffffff']
    preview = ET.Element(tag('svg'), width='1440', height='1440', viewBox='0 0 1440 1440')
    ET.SubElement(preview, tag('rect'), width='1440', height='1440', fill='white')
    entries = []
    for index, item in enumerate(catalog['icons']):
        source = REPO / '.cache/icon-vector-input' / (item['id'].replace('/', '--') + '.png')
        vector = ET.fromstring(config.convert_bytes(source.read_bytes()))
        vector.set('viewBox', f"0 0 {item['width'] * 4} {item['height'] * 4}")
        vector.set('width', str(item['width']))
        vector.set('height', str(item['height']))
        label = item['id'].split('/')[-1]
        ET.SubElement(vector, tag('title')).text = label.replace('-', ' ')
        target = OUTPUT / Path(item['file']).with_suffix('.svg')
        target.parent.mkdir(parents=True, exist_ok=True)
        ET.ElementTree(vector).write(target, encoding='utf-8', xml_declaration=True)
        entries.append(dict(id=item['id'], file=target.relative_to(OUTPUT).as_posix(),
                            width=item['width'], height=item['height']))
        add_preview_icon(preview, vector, index, label)
    ET.ElementTree(preview).write(OUTPUT / 'preview.svg', encoding='utf-8', xml_declaration=True)
    manifest = dict(generator='vtracer', version=version('vtracer'),
                    alphaThreshold=128, traceScale=4, palette=['#000000', '#ffffff'], icons=entries)
    (OUTPUT / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    print(f'Exported {len(entries)} SVG icons to {OUTPUT}')


if __name__ == '__main__':
    main()
