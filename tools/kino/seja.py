"""Resample Live Link Face takes used in scene02. Source and license in docs/avoti.md."""
from pathlib import Path
import csv
import sys

fields = ['BrowOuterUpLeft', 'BrowInnerUp', 'BrowDownLeft', 'EyeSquintLeft',
          'CheekSquintLeft', 'NoseSneerLeft', 'MouthSmileRight']
with open(sys.argv[1], newline='') as source:
    frames = list(csv.DictReader(source))


def samples(indices, fields):
    return [[round(100*float(frames[i][field])) for field in fields] for i in indices]


out = ['// Generated with tools/kino/seja.py from alex_rom_3.csv (Alexandre Donciu-Julin, MIT).',
       '// EyeBlinkLeft, EyeBlinkRight in percent, every frame.',
       'export const blinkTake=' + str(samples(range(72, 81), ['EyeBlinkLeft', 'EyeBlinkRight'])) + ';',
       '// ' + ', '.join(fields) + ', in percent, every second frame.']
for name, start, end in [('raiseTake', 386, 430), ('frownTake', 3603, 3669), ('smileTake', 3673, 3699)]:
    out.append('export const '+name+'=[')
    out.extend(' '+str(row)+',' for row in samples(range(start, end+1, 2), fields))
    out.append('];')
Path('src/kino/seja.js').write_text('\n'.join(out)+'\n')
