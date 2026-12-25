"""Only these reviewed stills and the static selection page leave the studio."""
CODES = tuple(f"{group}{n}" for group in "ABCD" for n in (1, 2, 3))
FILES = ("pig-lab/index.html", "pig-lab/album.css", *(f"pig-lab/{code}.jpg" for code in CODES))
