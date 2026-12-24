"""Render only the reviewed post table, never the rest of the research notes."""
from html import escape
from pathlib import Path
import re


def render_posts(notes: Path) -> str:
    row = re.compile(
        r'\| \[([^\]]+)\]\((https://www.douyin.com/video/[0-9]{19})\) '
        r'\| (?:\d\d-\d\d|—) \| (\d+) \| (\d+|—) \| (\d+\.\d+|—) \|'
    )
    posts = [match.groups() for line in notes.read_text().splitlines()
             if (match := row.fullmatch(line))]
    assert len(posts) == len({post[1] for post in posts}) == 27
    assert sum(int(p[2]) for p in posts[:3]) == 717459
    assert sum(int(p[2]) for p in posts) == 773094
    rows = []
    for title, url, likes, shares, duration in posts:
        shares = f'{int(shares):,}' if shares != '—' else shares
        seconds = f'{float(duration):.1f}' if duration != '—' else duration
        rows.append(f'<tr><td><a href="{url}" target="_blank" rel="noopener noreferrer">'
                    f'{escape(title)}</a></td><td>{int(likes):,}</td>'
                    f'<td>{shares}</td><td>{seconds}</td></tr>')
    return '\n'.join(rows)
