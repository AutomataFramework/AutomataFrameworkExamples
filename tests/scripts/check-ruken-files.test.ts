import { describe, expect, test } from 'bun:test'
import { type GameFile, rukenFileProblems } from '../../scripts/check-ruken-files.ts'

const file = (path: string, size = 10, kind: GameFile['kind'] = 'file'): GameFile => ({ path, size, kind })
const good = (): { files: GameFile[]; texts: Record<string, string> } => ({
  files: [file('index.html'), file('files/main.js'), file('style.css')],
  texts: {
    'index.html': '<script type="module" src="./files/main.js"></script><link href="./style.css" rel="stylesheet">',
    'files/main.js': 'import("./other.js"); const a = "/not-a-file"',
    'style.css': 'body { background: url(./a.png) }',
  },
})
const problemsWith = (change: (g: ReturnType<typeof good>) => void) => {
  const g = good()
  change(g)
  return rukenFileProblems(g.files, g.texts)
}

describe("Ruken's file rules", () => {
  test('a good folder passes', () => {
    const g = good()
    expect(rukenFileProblems(g.files, g.texts)).toEqual([])
  })

  test('each rule fails with its own words', () => {
    expect(problemsWith((g) => (g.files = g.files.filter((f) => f.path !== 'index.html')))).toEqual([
      'There is no index.html at the top of the folder.',
    ])
    expect(problemsWith((g) => g.files.push(file('link.js', 0, 'link')))).toEqual([
      'link.js is a link to another file. Ruken copies real files only.',
    ])
    expect(problemsWith((g) => g.files.push(file('big.bin', 100, 'lfs')))).toEqual([
      'big.bin is stored with Git LFS, which Ruken cannot copy.',
    ])
    expect(problemsWith((g) => g.files.push(...Array.from({ length: 1498 }, (_, i) => file(`f/${i}.js`))))).toEqual([
      'The folder has 1,501 files. The most Ruken takes is 1,500.',
    ])
    expect(problemsWith((g) => g.files.push(file('huge.bin', 50_000_001)))).toEqual([
      'huge.bin is 50,000,001 bytes. The biggest single file Ruken takes is 50,000,000.',
    ])
    expect(problemsWith((g) => g.files.push(...Array.from({ length: 9 }, (_, i) => file(`p${i}.bin`, 45_000_000))))).toEqual([
      'The files add up to 405,000,030 bytes. The most Ruken takes is 400,000,000.',
    ])
    expect(problemsWith((g) => g.files.push(file('a/../b.js')))).toEqual(["a/../b.js has a name Ruken can't serve."])
  })

  test('in HTML, src, href, action or poster from the top of the site fails, with or without an ending or quotes', () => {
    const html = (text: string) => problemsWith((g) => (g.texts['index.html'] = text))
    expect(html('<a href="/play">Play</a>')).toEqual([
      'index.html asks for /play from the top of the site. Ruken needs ./play.',
    ])
    expect(html('<form action="/save"></form>')).toEqual([
      'index.html asks for /save from the top of the site. Ruken needs ./save.',
    ])
    expect(html('<script src="/main"></script>')).toEqual([
      'index.html asks for /main from the top of the site. Ruken needs ./main.',
    ])
    expect(html('<video poster="/p"></video>')).toEqual(['index.html asks for /p from the top of the site. Ruken needs ./p.'])
    expect(html('<img src=/a.png>')).toEqual(['index.html asks for /a.png from the top of the site. Ruken needs ./a.png.'])
    expect(html("<a href='/'>Home</a>")).toEqual(['index.html asks for / from the top of the site. Ruken needs ./.'])
    expect(html('<script src="//cdn.example/a.js"></script><a href="./play">Play</a>')).toEqual([])
  })

  test('an address from the top of the site fails, in HTML, CSS and JS', () => {
    expect(problemsWith((g) => (g.texts['index.html'] = '<script src="/main.js"></script>'))).toEqual([
      'index.html asks for /main.js from the top of the site. Ruken needs ./main.js.',
    ])
    expect(problemsWith((g) => (g.texts['style.css'] = 'a { background: url(/a.png) }'))).toEqual([
      'style.css asks for /a.png from the top of the site. Ruken needs ./a.png.',
    ])
    expect(problemsWith((g) => (g.texts['files/main.js'] = 'import("/assets/a.js")'))).toEqual([
      'files/main.js asks for /assets/a.js from the top of the site. Ruken needs ./assets/a.js.',
    ])
  })
})
