"""Fast checks without Blender or a GPU."""
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import wave
import kino


class KinoTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)

    def test_new_and_existing(self):
        info = dict(start=1,end=48,cuts=[1,22])
        source = self.root/'scene.blend'
        source.touch()
        with patch.object(kino,'OUT',self.root), patch.object(kino,'inspect',return_value=info), \
                patch.object(kino,'blend'), patch('sys.argv',['kino','new','demo']), \
                patch('builtins.print'):
            (self.root/'assets').mkdir()
            (self.root/'assets'/'Tomass-5.blend').touch()
            kino.main()
            with self.assertRaises(FileExistsError):
                kino.main()
            with patch('sys.argv',['kino','init','part',str(source),'--first','25']):
                kino.main()
        def cfg(name):
            return json.loads((self.root/name/'scene.json').read_text(encoding='utf8'))
        self.assertEqual(cfg('demo')['closeups'],[[22,48]])
        self.assertEqual(cfg('part')['proof'],[25,36,48])
        self.assertEqual(cfg('part')['audio_first'],1)
        self.assertIn('22–48',(self.root/'demo'/'plans.md').read_text(encoding='utf8'))

    def test_audio_offset_and_length(self):
        wav = self.root/'voice.wav'
        with wave.open(str(wav),'wb') as audio:
            audio.setparams((1,2,48000,0,'NONE',''))
            audio.writeframes(bytes(48000*2))
        kino.validate_audio(wav,25,25,48)
        for first in (1,24,26):
            with self.assertRaises(ValueError):
                kino.validate_audio(wav,first,25,48)

    def test_resume(self):
        path = self.root/'demo.blend'
        path.write_bytes(b'v1')
        old = kino.digest(dict(mode='preview'),path)
        self.assertNotEqual(old,kino.digest(dict(mode='final'),path))
        path.write_bytes(b'v2')
        self.assertNotEqual(old,kino.digest(dict(mode='preview'),path))
        self.assertFalse(kino.png(path,1280))
