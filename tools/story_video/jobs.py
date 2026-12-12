# Prompts for the five opening-story clips (Seedance 2.0 reference-to-video via EvoLink).
# usage: python jobs.py            -> write job files, print word counts
import json, os

HERE = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/')
REF = HERE + '/ref/'

STYLE = ('Stylized 3D cartoon animation in exactly the 3D art style of @image1: flat-shaded low-poly models, '
         'soft rounded toy-like shapes, matte pastel colours, no outlines, no realistic textures, gentle soft lighting.')
SPACE = 'The background is deep indigo-violet space sprinkled with small soft stars.'
END = ('One single continuous shot with slow, smooth camera motion. '
       'No text, no letters, no numbers, no captions, no subtitles, no speech bubbles, no logos.')

SCENES = {
    # 1 — the galaxy is full of worlds; almost none of them has ever said a word
    's1': dict(
        images=['planet_stone.png'],
        prompt=' '.join([
            STYLE, SPACE,
            'A wide view of open space. Six tiny toy-like planets float far apart from each other across the frame, '
            'each one a different colour and each built in the same style as the little planet in @image1: '
            'a sky-blue one, a coral-orange one with a thin pale ring, a teal one, a lilac one, a small butter-yellow one '
            'and a small green one. Each planet turns very slowly.',
            'Nothing else is there: no spaceships, no stations, no lights, no signals.',
            'The camera drifts very slowly sideways past the planets, with gentle parallax between the near and the far ones.',
            'Vast, quiet, peaceful, slightly lonely mood.',
            END,
        ])),
    # 2 — the Bureau: it would be nice to have someone to talk to
    's2': dict(
        images=['planet_stone.png'],
        prompt=' '.join([
            STYLE, SPACE,
            '@image1 is only the reference for the 3D style, the colours and the starry background; the planet itself is not in this shot.',
            'In the centre floats a small friendly space station, a solid 3D low-poly model seen in three-quarter view from slightly above: '
            'a short round dark-violet tower with rows of warm yellow lit windows, a rounded teal dome roof, a small pale radio dish on top, '
            'and one wide pale-lilac ring that circles the tower and carries two coral-orange pods. It has soft shading and volume like the planet in @image1.',
            'The radio dish sends out soft glowing yellow ring-shaped waves, one after another; they expand slowly into the empty space '
            'to the right and fade away. Nothing answers.',
            'The camera slowly orbits a little around the station.',
            'Hopeful but lonely mood.',
            END,
        ])),
    # 3 — the Bureau quietly helps young civilizations along
    's3': dict(
        images=['village_z16.png', 'saucer.png'],
        prompt=' '.join([
            STYLE,
            'Evening on a small young world, a different planet from the one in @image1: a gently curved meadow of warm sand-yellow grass '
            'with low-poly trees and a few grey standing stones, under a dusky violet sky with the first stars.',
            'A few little stone-age villagers live here. They are built exactly like the villagers in @image1 '
            '(round head, big white eyes, two thin antennae with ball tips, simple brown tunic), but their skin is sky-blue.',
            'The flying saucer shown in @image2 (pale lilac-grey disc, sky-blue glass dome, warm yellow lights around the rim) '
            'hovers silently in the sky above the meadow and gently lowers a simple wooden cart wheel down onto the grass inside a soft pale-blue beam of light.',
            'Three villagers stop, stare up, then shuffle carefully toward the wheel; one of them pokes it with a finger and hops back.',
            'The camera slowly pushes in toward the wheel and the villagers.',
            'Warm, gentle, slightly funny mood.',
            END,
        ])),
    # 4 — every field officer is out; what is left is one intern
    's4': dict(
        images=['village_z16.png'],
        prompt=' '.join([
            STYLE,
            'Interior of a cosy round office on a space station: soft lilac walls, a simple desk, and a wide round window showing deep indigo space with small stars.',
            'Two alien characters stand facing each other. Both are solid 3D characters built in the same style as the villagers in @image1 '
            '(round head, big white eyes, thin antennae with ball tips, simple rounded body, short arms and legs).',

            'On the left, the supervisor: tall, teal skin, two antennae with yellow ball tips, heavy frowning eyebrows, a flat stern mouth, '
            'a neat coral-orange uniform with a cream collar.',
            'On the right, the intern: only half as tall, butter-yellow skin, one single antenna with a teal ball tip, a teal uniform, '
            'wide worried eyes, hugging a small coral-orange lunchbox against its chest.',
            'Between them floats a small glowing hologram of a tiny green planet.',
            'The supervisor points at the hologram, then points firmly at the intern. The intern looks left, looks right, '
            'then slowly points at itself in disbelief while its antenna droops.',
            'The camera slowly pushes in. Dry, gently comic mood.',
            END,
        ])),
    # 5 — one ship, one cargo bay, one supervisor on the line
    's5': dict(
        images=['planet_stone.png', 'saucer.png'],
        prompt=' '.join([
            STYLE, SPACE,
            'The flying saucer shown in @image2 (pale lilac-grey disc, sky-blue glass dome, warm yellow lights around the rim) '
            'glides away from the camera through space toward the tiny green planet shown in @image1.',
            'The planet starts small and far away near the centre of the frame and slowly grows as the camera follows behind the saucer; '
            'at the end the planet fills about half of the frame and the saucer slows down and hovers just above it.',
            'The planet looks exactly as in @image1: a wild little green world with blue ponds, grey rocks, tiny trees and small white clouds, '
            'and no buildings at all.',
            'Calm, quiet, slightly lonely mood.',
            END,
        ])),
}


def job(name, quality, duration, tag):
    s = SCENES[name]
    body = dict(model='seedance-2.0-reference-to-video', prompt=s['prompt'], duration=duration,
                quality=quality, aspect_ratio='16:9', generate_audio=False)
    path = '%s/%s_%s.json' % (HERE, name, tag)
    json.dump(dict(images=[REF + i for i in s['images']], body=body), open(path, 'w', encoding='utf-8'), indent=1)
    return path


if __name__ == '__main__':
    for k, s in SCENES.items():
        p = s['prompt']
        bad = [w for w in ('remove', 'replace', 'extend', 'delete', 'edit') if w in p.lower()]
        print(k, len(p.split()), 'words', len(p), 'chars', 'refs:', s['images'], 'risky words:', bad)
        for i in s['images']:
            assert os.path.exists(REF + i), i
