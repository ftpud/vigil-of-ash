"""Generate music and long sound cues with the Codex sound app. Usage: gensound.py [id ...]  -> art_src/sound/<id>.wav"""
import json, subprocess, sys, os
from concurrent.futures import ThreadPoolExecutor
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = R + "/art_src/sound"
def sec(a, b, d, l=None): return {"start": a, "end": b, "description": d, **({"label": l} if l else {})}
MUS = "Instrumental only, no lyrics, no speech. High quality cinematic orchestral recording, wide stereo, large cathedral reverb. Steady level from the first second to the last, no intro silence, no fade out, so that it can loop."
JOBS = {
 # times follow Boss.transform() in src/boss.js
 "unwrap": {"seconds": 15.5, "caption": {"description": "Cinematic fantasy sound design for a video game cutscene, no speech. A colossal ancient seed pod, as big as a house, slowly cracks and unfolds its giant leathery petals inside a vast stone cathedral, and a radiant ominous presence awakens. Creaking wood and leather, groaning timber, cracking bark, heavy canvas, deep sub bass, dark wordless choir. Awe and dread."},
  "sections": [sec(0, 1.4, "Three deep muffled booms from inside the pod at 0.5, 0.95 and 1.3 seconds, low timber groan"), sec(1.4, 3.2, "A crack runs down the shell, splintering and accelerating, sub bass tension rising"), sec(3.2, 4.3, "Two powerful wrenching wooden creaks at 3.2 and 3.8 seconds, ropes snapping"), sec(4.3, 6.6, "The whole pod opens at once, huge leathery petals creaking and unrolling, deep rumble, choir rising"), sec(6.6, 7.5, "Heavy petals land on the stone floor with a massive thud, dust settles, slow deep breath of air"), sec(7.5, 9.2, "Inner petals unfurl like great sails, creaking leather, dissonant whispering choir swells"), sec(9.2, 9.75, "Sudden near silence, one water drip"), sec(9.75, 11, "A soft click, then a sharp rising shimmering tone of light igniting"), sec(11, 15.5, "Enormous dark choir chord and brass blast with a sub bass explosion and shockwave, decaying into long cathedral reverb")]},
 "explore": {"seconds": 120, "caption": {"description": "Dark fantasy ambient score for exploring a ruined mountain path under an eclipse. Very sparse and melancholic: solo cello and viola da gamba, distant wordless female voice, low string drone, faint funeral bell, long silences between phrases filled by the drone. D minor, about 50 bpm, lonely, sacred, beautiful, uneasy. " + MUS}},
 "boss1": {"seconds": 120, "caption": {"description": "Orchestral boss battle music for a fantasy video game, first phase. Ominous and driving: taiko and bass drum, low staccato cellos and basses, growling trombones, tolling bell. D minor, 132 bpm, 4/4, relentless, strong clear pulse. Orchestra only, no voices. " + MUS}},
 "boss2": {"seconds": 120, "caption": {"description": "Orchestral boss battle music for a fantasy video game, final phase at full intensity. Pipe organ, fast string ostinato, large taiko ensemble, blaring brass, tragic soaring violin melody on top. D minor, 148 bpm, 4/4, epic and desperate, strong clear pulse. Orchestra only, no voices. " + MUS}},
}
def run(k):
    args = json.dumps(JOBS[k]); msg = f"""Call the tool mcp__codex_apps__sound_generate_audio exactly once with exactly these arguments:
{args}
If it returns a pending task, poll mcp__codex_apps__sound_get_audio_result until it is complete. Do not generate a second time, even if you think the result could be better. Save the finished WAV as {OUT}/{k}.wav (copy or download it there). If you cannot save it, print the reason and the tool result with any URLs or tokens removed. If saving fails for one route, try the sound app's own documented save script or a file the tool already returned; do not regenerate. Finally print one line: DONE <file size in bytes>, or FAILED <reason>."""
    r = subprocess.run(["codex", "exec", "--skip-git-repo-check", "-s", "workspace-write", "-c", "sandbox_workspace_write.network_access=true", "-C", OUT, msg], stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=1500)
    return k, r.returncode, r.stdout.strip()[-900:], "" if os.path.exists(f"{OUT}/{k}.wav") else r.stderr.strip()[-1200:]
if __name__ == "__main__":
    ids = [i for i in (sys.argv[1:] or JOBS) if not os.path.exists(f"{OUT}/{i}.wav")]
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(run, ids): print(*r, sep="\n", flush=True)
