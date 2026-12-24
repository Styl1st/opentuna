"""Convertit des partitions LilyPond de Mutopia en tablatures alphaTex (src/tabs/*.atex).

Usage : python3 scripts/mutopia/convert.py <dossier MutopiaProject/ftp> [pièce…]
Il faut LilyPond 2.24. Les doigtés suivent ceux de la partition (doigt, corde, position)
quand elle les indique ; sinon ils sont calculés pour déplacer la main le moins possible.
"""

import json
import re
import subprocess
import sys
import tempfile
from collections import defaultdict
from fractions import Fraction as F
from itertools import product
from pathlib import Path

HERE = Path(__file__).parent
OUT = HERE.parent.parent / 'src' / 'tabs'

STANDARD = 'E4 B3 G3 D3 A2 E2'
DROP_D = 'E4 B3 G3 D3 A2 D2'
DROP_CS = 'D#4 A#3 F#3 C#3 G#2 C#2'
BASS = 'G2 D2 A1 E1'
NYLON, STEEL, DRIVE, DISTORTION, PICKED_BASS = 24, 25, 29, 30, 34

SOURCE = 'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id={}'
CC0 = 'CC0 1.0'
BY_SA = 'CC BY-SA 4.0'


def solo(variables):
    return '\\score { \\new Staff = "solo" { %s } \\layout {} }' % variables


# track : nom, portées retenues, instrument, accordage, décalage en demi-tons.
# La guitare s'écrit une octave au-dessus de ce qu'on entend, d'où les -12.
PIECES = {
    'beethoven-symphonie-5': dict(
        title='Symphonie n° 5', subtitle='Premier mouvement, exposition', music='L. van Beethoven',
        credit='Arrangement F. Liszt et J. J. Olson', licence=CC0, id=2202, tempo=200, bars=124,
        sources=[('BeethovenLv/O67/sym5-1-guitar-duo/sym5-1-guitar-duo.ly', None, None)],
        tracks=[('Guitare 1', 'up', DRIVE, STANDARD, -12), ('Guitare 2', 'dn', DRIVE, DROP_D, -12)]),
    'vivaldi-ete': dict(
        title='L’Été', subtitle='Presto', music='A. Vivaldi',
        credit='Gravure anonyme, adaptée à la guitare pour OpenTuna', licence=BY_SA, id=336, tempo=132,
        sources=[('VivaldiA/O8/summer/summer-lys/summer3.ly', None, solo('\\ViolinoPrincipaleSummerThree')),
                 ('VivaldiA/O8/summer/summer-lys/summer3d.ly', None,
                  solo('\\VioloncelloSummerThree').replace('solo', 'bass'))],
        tracks=[('Guitare', 'solo', DISTORTION, STANDARD, -12), ('Basse', 'bass', PICKED_BASS, BASS, -12)]),
    'grieg-roi-de-la-montagne': dict(
        title='Dans l’antre du roi de la montagne', subtitle='Transposé pour le drop C♯', music='E. Grieg',
        credit='Gravure Coyau, adaptée à la guitare pour OpenTuna', licence=CC0, id=1888, tempo=144,
        sources=[('GriegE/O46/Dans_l_antre_du_roi_de_la_montagne/Dans_l_antre_du_roi_de_la_montagne.ly', r'^\\score',
                  '\\score { << \\new Staff = "one" \\rightOne \\new Staff = "two" \\rightTwo '
                  '\\new Staff = "left" \\left >> \\layout {} }')],
        tracks=[('Guitare 1', 'one', DISTORTION, DROP_CS, 2),
                ('Guitare 2', 'two', DISTORTION, DROP_CS, 2),
                ('Basse', 'left', PICKED_BASS, BASS, 2)]),
    'paganini-caprice-24': dict(
        title='Caprice n° 24', subtitle='Thème et variations', music='N. Paganini',
        credit='Gravure Samuel Rummel, adaptée à la guitare pour OpenTuna', licence=BY_SA, id=2000, tempo=100,
        sources=[('PaganiniN/O1/Caprice_24/Caprice_24.ly', r'^\\score', solo('\\music \\varI \\varII \\varVIIII'))],
        tracks=[('Guitare', 'solo', DRIVE, STANDARD, -12)]),
    'bach-bourree': dict(
        title='Bourrée en mi mineur', subtitle='BWV 996', music='J. S. Bach',
        credit='Gravure Rudy Matela', licence=CC0, id=1743, tempo=150, pickup='1/4',
        sources=[('BachJS/BWV996/bourree/bourree.ly', None, None)],
        tracks=[('Guitare', 'up down', STEEL, STANDARD, 0)]),
    'beethoven-lettre-a-elise': dict(
        title='Lettre à Élise', subtitle='', music='L. van Beethoven',
        credit='Arrangement J. J. Olson', licence=CC0, id=2059, tempo=72, pickup='1/8',
        sources=[('BeethovenLv/WoO59/fur-elise-guitar-duo/fur-elise-guitar-duo.ly', None, None)],
        tracks=[('Guitare 1', 'up', NYLON, STANDARD, -12), ('Guitare 2', 'down', NYLON, STANDARD, -12)]),
    'beethoven-clair-de-lune': dict(
        title='Clair de lune', subtitle='Adagio sostenuto', music='L. van Beethoven',
        credit='Arrangement F. Tárrega et J. J. Olson', licence=CC0, id=2101, tempo=56,
        sources=[('BeethovenLv/O27/moonlight-guitar-duo/moonlight-guitar-duo.ly', None, None)],
        tracks=[('Guitare 1', 'up', NYLON, STANDARD, -12), ('Guitare 2', 'dn', NYLON, DROP_D, -12)]),
    'galilei-saltarello': dict(
        title='Saltarello', subtitle='', music='V. Galilei',
        credit='Transcription E. Akbas et F. Bruni', licence=CC0, id=110, tempo=132,
        sources=[('GalileiV/saltarello/saltarello.ly', None, None)],
        tracks=[('Guitare', 'staff', NYLON, DROP_D, 0)]),
    'petzold-menuet': dict(
        title='Menuet en sol', subtitle='BWV Anh. 114', music='C. Petzold, longtemps attribué à J. S. Bach',
        credit='Transcription E. Akbas et Y. Kirschhoffer', licence=CC0, id=695, tempo=120,
        sources=[('BachJS/BWVAnh114/anna-magdalena-04-guitar-tab/anna-magdalena-04-guitar-tab.ly', None, None)],
        tracks=[('Guitare', '', NYLON, STANDARD, -12)]),
}

NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
ROMAN = {'I': 1, 'V': 5, 'X': 10}


def midi(name):
    return NAMES[name[0]] + ('#' in name) + 12 * (int(name[-1]) + 1)


def roman(text):
    """Position écrite au-dessus d'une note : « IX », « (IX) » ou « b_IX » pour un barré."""
    match = re.fullmatch(r'\(?(?:[bB]_)?([IVX]+)\)?', text.strip())
    if not match:
        return None
    values = [ROMAN[c] for c in match[1]]
    return sum(-v if v < max(values[i:]) else v for i, v in enumerate(values))


class Note:
    def __init__(self, stream, time, grace, length, pitch, finger, string, tied):
        self.voice = stream[2]
        self.stream, self.time, self.grace, self.length = stream, time, grace, length
        self.pitch, self.finger, self.hint, self.tied = pitch, finger, string, tied
        self.held = False  # suite d'une note liée : on ne la rejoue pas
        self.string = self.fret = None


def engrave(ftp, sources):
    """Fait lire la partition à LilyPond et récupère chaque note, avec les répétitions dépliées."""
    notes, positions, meters, ties = [], {}, {}, set()
    for path, cut, score in sources:
        text = subprocess.run(['convert-ly', ftp / path], capture_output=True, text=True).stdout
        text = re.sub(r'^\\version.*$', '', text, flags=re.M).replace('\\repeat volta', '\\repeat unfold')
        if cut:
            text = text[:re.search(cut, text, re.M).start()]
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / 'piece.ly'
            source.write_text(f'\\version "2.24.0"\n{(HERE / "dump.ily").read_text()}\n{text}\n{score or ""}')
            dump = subprocess.run(['lilypond', '-dno-print-pages', '-o', folder, source],
                                  capture_output=True, text=True, check=True).stdout
        for line in dump.splitlines():
            if not line.startswith('@'):
                continue
            kind, staff, voice, context, time, *rest = line[1:].split('|')
            stream, time = (staff, voice, context), F(time)
            if kind == 'T':
                ties.add((context, time))
            elif kind == 'X':
                if roman(rest[0]):
                    positions[staff, time] = roman(rest[0])
            else:
                grace, length, pitch, finger, string, tied, meter = rest
                notes.append(Note(stream, time, F(grace), F(length), int(pitch) + 60,
                                  int(finger) if finger else None, int(string) if string else None, tied == '1'))
                meters[time] = tuple(int(n) for n in re.findall(r'\d+', meter))
    for note in notes:
        note.tied |= (note.voice, note.time) in ties and not note.grace
    return notes, positions, meters


def bar_starts(meters, end):
    """Débuts de mesure et chiffrages. Une levée complète la première mesure par un silence."""
    times = sorted(meters)
    bars, start = [], F(0)
    while start < end:
        meter = meters[max((t for t in times if t <= start), default=times[0])]
        bars.append((start, meter))
        start += F(*meter)
    return bars


def fold(notes, bars, low, high):
    """Ramène dans l'étendue de l'instrument, par octaves et par phrases de deux mesures."""
    phrases = defaultdict(list)
    for note in notes:
        phrases[sum(start <= note.time for start, _ in bars) // 2].append(note)
    for phrase in phrases.values():
        # On ne déplace toute la phrase que si plus d'un quart de ses notes sort de l'étendue.
        shift = min((0, 12, -12, 24, -24),
                    key=lambda s: sum(not low <= n.pitch + s <= high for n in phrase) + abs(s) * len(phrase) / 48)
        for note in phrase:
            note.pitch += shift
            while note.pitch < low:
                note.pitch += 12
            while note.pitch > high:
                note.pitch -= 12


def finger(notes, positions, strings, frets):
    """Choisit corde et case de chaque note : le chemin le moins coûteux pour la main gauche."""
    chords = defaultdict(list)
    for note in notes:
        if not note.held:
            chords[note.time, note.grace].append(note)
    paths = [(0, 2, None)]  # coût, case de l'index, (chemin précédent, notes, cordes)
    sounding, position = [], None
    for key in sorted(chords):
        chord = chords[key]
        time = key[0]
        position = next((positions[n.stream[0], time] for n in chord if (n.stream[0], time) in positions), position)
        sounding = [n for n in sounding if n.time + n.length > time]
        options = []
        for choice in product(range(len(strings)), repeat=len(chord)):
            cells = [n.pitch - strings[s] for n, s in zip(chord, choice)]
            if len(set(choice)) < len(choice) or min(cells) < 0 or max(cells) > frets:
                continue
            pressed = [c for c in cells if c]
            hands = {max(1, c - f) for c in pressed for f in range(4)} if pressed else {None}
            for hand in hands:
                cost = 0
                for note, string, cell in zip(chord, choice, cells):
                    if note.hint and note.hint != string + 1:
                        cost += 20
                    if note.finger is not None and (note.finger == 0) != (cell == 0):
                        cost += 20
                    if cell:
                        cost += max(0, cell - hand - 3) * 4 + max(0, hand - cell) * 4
                        if note.finger:
                            cost += 2 * abs(cell - hand - note.finger + 1)
                            if position:
                                cost += 2 * abs(cell - position - note.finger + 1)
                        elif position:
                            cost += 3 * max(0, position - 1 - cell, cell - position - 4)
                    elif hand and hand > 5:
                        cost += 2  # corde à vide au milieu d'un passage dans les aigus
                options.append((cost + (hand or 0) * 0.15, hand, choice))
        if not options:
            # Accord impossible à la guitare : on enlève l'unisson ou la note du milieu.
            chord.sort(key=lambda n: n.pitch)
            pitches = [n.pitch for n in chord]
            double = next((i for i in range(1, len(chord)) if pitches[i] == pitches[i - 1]), len(chord) // 2)
            dropped = chord.pop(double)
            dropped.length = 0
            chords[key] = chord
            return finger([n for n in notes if n.length], positions, strings, frets)
        options = sorted(options, key=lambda o: o[0])[:60]
        following = []
        for cost, hand, choice in options:
            # Une corde qui sonne encore ne doit pas être reprise par une autre voix.
            cost += sum(3 for n in sounding for s in choice if n.length > F(1, 8) and n.pitch in
                        range(strings[s], strings[s] + 5) and n.voice not in [c.voice for c in chord])
            best = min(paths, key=lambda p: p[0] + (abs(p[1] - hand) if hand else 0))
            total = best[0] + cost + (abs(best[1] - hand) if hand else 0)
            following.append((total, hand or best[1], (best[2], chord, choice)))
        paths = following
        sounding += chord
    step = min(paths, key=lambda p: p[0])[2]
    while step:
        step, chord, choice = step
        for note, string in zip(chord, choice):
            note.string, note.fret = string + 1, note.pitch - strings[string]
    return notes


def split(start, length):
    """Découpe une durée en figures écrites : (longueur, texte, effets)."""
    while length:
        for base in (1, 2, 4, 8, 16, 32, 64):
            unit = F(1, base)
            found = next(((unit * ratio, effects) for ratio, effects in
                          [(F(3, 2), ['d']), (F(1), []), (F(2, 3), ['tu 3'])] if unit * ratio <= length
                          and (unit * ratio == length or
                               (ratio != F(2, 3) and is_binary(length - unit * ratio) and is_binary(start))
                               or (ratio == F(2, 3) and not is_binary(length)))), None)
            if found:
                yield found[0], base, found[1]
                start, length = start + found[0], length - found[0]
                break
        else:
            raise ValueError(f'durée impossible à écrire : {length}')


def is_binary(value):
    return value.denominator & (value.denominator - 1) == 0


def beat(notes, base, effects, tie=False):
    if not notes:
        content = 'r'
    else:
        cells = [f'{"-" if tie or n.held else n.fret}.{n.string}' for n in sorted(notes, key=lambda n: n.string)]
        content = cells[0] if len(cells) == 1 else f'({" ".join(cells)})'
    return f'{content}.{base}' + (f' {{{" ".join(effects)}}}' if effects else '')


def write_bar(start, meter, notes):
    """Une mesure pour une voix."""
    end, time, beats = start + F(*meter), start, []
    groups = defaultdict(list)
    for note in notes:
        groups[note.time, note.grace].append(note)
    keys = sorted(groups)
    for i, key in enumerate(keys):
        chord = groups[key]
        if key[0] > time:
            beats += [beat([], b, e) for _, b, e in split(time, key[0] - time)]
            time = key[0]
        if key[1]:
            beats.append(beat(chord, 16, ['gr']))
            continue
        after = next((k[0] for k in keys[i + 1:] if k[0] > key[0]), end)
        length = min(max(n.length for n in chord), after - time)
        for j, (part, b, e) in enumerate(split(time, length)):
            beats.append(beat(chord, b, e, j > 0))
            time += part
    if time < end:
        beats += [beat([], b, e) for _, b, e in split(time, end - time)]
    return ' '.join(beats)


def convert(ftp, slug):
    piece = PIECES[slug]
    notes, positions, meters = engrave(ftp, piece['sources'])
    first = min(meters)
    end = max(n.time + n.length for n in notes)
    # Levée : on recule le début pour que les barres de mesure tombent juste.
    pickup = piece.get('pickup')
    if pickup:
        offset = F(*meters[first]) - F(pickup)
        for note in notes:
            note.time += offset
        positions = {(s, t + offset): p for (s, t), p in positions.items()}
        meters = {t + offset: m for t, m in meters.items()} | {F(0): meters[first]}
        end += offset
    bars = bar_starts(meters, end)[:piece.get('bars')]
    limit = bars[-1][0] + F(*bars[-1][1])
    lines = [f'// {piece["credit"]}, {piece["licence"]}',
             f'// {SOURCE.format(piece["id"])}',
             f'\\title "{piece["title"]}"' + (f' \\subtitle "{piece["subtitle"]}"' if piece['subtitle'] else ''),
             f'\\music "{piece["music"]}"',
             f'\\tempo {piece["tempo"]}']
    for name, staves, instrument, tuning, shift in piece['tracks']:
        strings = [midi(n) for n in tuning.split()]
        track = [n for n in notes if n.time < limit and n.stream[0] in (staves.split() or [''])]
        for note in track:
            note.pitch += shift
        frets = 20 if tuning == BASS else 22
        if min(n.pitch for n in track) < strings[-1] or max(n.pitch for n in track) > strings[0] + frets:
            fold(track, bars, strings[-1], strings[0] + frets - 3)
        ends = {(n.voice, n.pitch, n.time + n.length): n for n in track if n.tied}
        for note in sorted(track, key=lambda n: n.time):
            note.before = ends.get((note.voice, note.pitch, note.time))
            note.held = note.before is not None and not note.grace
        track = finger(track, positions, strings, frets)
        for note in sorted(track, key=lambda n: n.time):
            if note.held:
                note.string, note.fret = note.before.string, note.before.fret
        voices = [[], []]
        for start, meter in bars:
            inside = [n for n in track if start <= n.time < start + F(*meter)]
            streams = defaultdict(list)
            for note in inside:
                streams[note.voice].append(note)
            ordered = sorted(streams.values(), key=lambda s: -sum(n.pitch for n in s) / len(s))
            # shortcut: deux voix par guitare, la troisième est ajoutée à la deuxième.
            ordered = ordered[:1] + [sum(ordered[1:], [])] if len(ordered) > 2 else ordered
            for i, voice in enumerate(voices):
                voice.append((start, meter, ordered[i] if i < len(ordered) else None))
        lines.append(f'\\track "{name}" \\staff {{score tabs}} \\instrument {instrument} \\tuning ({tuning})'
                     + (' \\clef F4' if tuning == BASS else ''))
        for i, voice in enumerate(voices):
            if i and not any(content for *_, content in voice):
                continue
            if any(content for *_, content in voices[1]):
                lines.append('\\voice')
            previous, written = None, []
            for start, meter, content in voice:
                sign = f'\\ts ({meter[0]} {meter[1]}) ' if meter != previous and not i else ''
                previous = meter
                written.append(sign + (write_bar(start, meter, content or []) if content or not i else ''))
            lines.append(' |\n'.join(written))
    OUT.mkdir(exist_ok=True)
    (OUT / f'{slug}.atex').write_text('\n'.join(lines) + '\n')
    print(f'{slug} : {len(bars)} mesures')


if __name__ == '__main__':
    for name in sys.argv[2:] or PIECES:
        convert(Path(sys.argv[1]), name)
    index = [dict(file=slug, name=piece['title'], composer=piece['music'], credit=piece['credit'],
                  licence=piece['licence'], source=SOURCE.format(piece['id'])) for slug, piece in PIECES.items()]
    (OUT / 'index.json').write_text(json.dumps(index, ensure_ascii=False, indent=2) + '\n')
