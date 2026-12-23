"""Build the casebook from reviewed text and five original illustrations only."""
import json
import re
from pathlib import Path


def render_book(folder: Path) -> str:
    data = json.loads((folder / "cases.json").read_text())
    assert len(data) == len({row['id'] for row in data}) == 100
    for i, row in enumerate(data, 1):
        assert row['n'] == i and re.fullmatch(r'\d{19}', row['id'])
        assert row['link'] == 'https://www.douyin.com/video/' + row['id']
        assert len(row['a'].split('｜')) == 3 and row['q'] and row['seen']
        assert max(float(x[:-1]) if x.endswith('万') else 0 for x in (row['likes'],row['shares'])) >= 10
    html = (folder / 'book.html').read_text()
    for art in ('egg','rabbit','peach','crisp','paw'):
        svg = (folder / 'art' / (art + '.svg')).read_text()
        assert svg.startswith('<svg') and not re.search(r'(?i)<script|<image|href=|on\w+=|<foreignObject|url\(',svg)
        html = html.replace('%%' + art + '%%', svg)
    payload = json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    return html.replace('%%DATA%%', payload)
