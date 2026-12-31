import { describe, expect, it } from 'vitest'
import appleMusic from '../../crates/host/src/apple_music.js?raw'
import appleMusicSignIn from '../../crates/host/src/apple_music_sign_in.js?raw'
import cabSound from '../../crates/host/src/cab_sound.js?raw'
import neteaseMusic from '../../crates/host/src/netease_music.js?raw'
import neteaseMusicSignIn from '../../crates/host/src/netease_music_sign_in.js?raw'
import spotify from '../../crates/host/src/spotify.js?raw'
import youtube from '../../crates/host/src/youtube.js?raw'
import youtubeMusic from '../../crates/host/src/youtube_music.js?raw'

/**
 * The scripts the host runs in the players' pages (crates/host/src), each as the host puts it in: the truck
 * speakers' script first, then the player's own, one script. One that doesn't compile does nothing at all (the
 * player never answers), so each is compiled here, never run.
 */
const AS_RUN: Record<string, string[]> = {
  YouTube: [cabSound, youtube],
  'Apple Music': [cabSound, appleMusic],
  'YouTube Music': [cabSound, youtubeMusic],
  Spotify: [cabSound, spotify],
  "Apple Music's sign-in": [appleMusicSignIn],
  'NetEase Cloud Music': [cabSound, neteaseMusic],
  "NetEase Cloud Music's sign-in": [neteaseMusicSignIn],
}

describe("the players' page scripts", () => {
  for (const [player, parts] of Object.entries(AS_RUN)) {
    it(`compile for ${player}`, () => {
      expect(() => new Function(parts.join('\n'))).not.toThrow()
    })
  }
})

it('keeps silent cab processors alive until the host retires their audio graph', () => {
  const source = new Function('window', cabSound + '\nreturn CABIN_SPACE')({})
  class Processor {
    port = { onmessage: (_event: { data: string }) => {} }
  }
  const processors: (Processor & { process: (inputs: unknown[], outputs: unknown[]) => boolean })[] = []
  new Function('AudioWorkletProcessor', 'sampleRate', 'registerProcessor', source)(
    Processor,
    48000,
    (_name: string, Type: new () => (typeof processors)[number]) => processors.push(new Type()),
  )
  expect(processors).toHaveLength(2)
  for (const processor of processors) {
    const output = [[new Float32Array(128), new Float32Array(128)]]
    expect(processor.process([], output)).toBe(true)
    processor.port.onmessage({ data: 'stop' })
    expect(processor.process([], output)).toBe(false)
  }
})
