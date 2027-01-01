import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { png, standIn } from './standin.ts'

const OPENAI = 'sk-proj-standin0123456789abcdef'
const GOOGLE = 'AIzaStandin0123456789abcdefghij'
const STORY = 'The Fox and the Kettle\n\nIt had snowed for nine days. A fox sat on the step.\n\n"Is that your kettle I hear?" said the fox.\n\n"It might be," said Nell.'

const go = (page: Page, name: string): Promise<void> => page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name }).click()
/** What every panel and every balloon of the open page looks like, by id. */
const looks = (page: Page): Promise<Record<string, string>> =>
  page.locator('.stage [data-id][data-of]').evaluateAll((all) => Object.fromEntries(all.map((g) => [g.getAttribute('data-id')!, g.innerHTML.replace(/_r_\w+?_\d*|«[^»]+»\d*|:r\w+:\d*/g, '')])))
const changed = (a: Record<string, string>, b: Record<string, string>): string[] => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]).sort()

const openPage = async (page: Page, n: number): Promise<void> => {
  await page.goto('/')
  await go(page, 'Change')
  await page.getByRole('button', { name: `Page ${n}`, exact: true }).click()
}
const drag = async (page: Page, what: string, dx: number, dy: number): Promise<void> => {
  const b = (await page.locator(what).first().boundingBox())!
  const [x, y] = [b.x + b.width / 2, b.y + b.height / 4]
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 5 })
  await page.mouse.up()
}

test('changing one balloon changes nothing else, and a reload loses nothing', async ({ page }) => {
  await openPage(page, 5)
  const before = await looks(page)
  await drag(page, '.stage [data-id="5c-1"]', -25, 15)
  const moved = await looks(page)
  expect(changed(before, moved)).toEqual(['5c-1'])
  await page.getByRole('textbox', { name: 'Words' }).fill('You are the moon, and you are *very* wet!')
  const said = await looks(page)
  expect(changed(moved, said)).toEqual(['5c-1'])
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.reload()
  await go(page, 'Change')
  await page.getByRole('button', { name: 'Page 5', exact: true }).click()
  expect(changed(said, await looks(page))).toEqual([])
})

test('swapping, another layout and undo', async ({ page }) => {
  await openPage(page, 2)
  const before = await looks(page)
  await page.locator('.stage [data-id="2d"]').click({ position: { x: 20, y: 120 } })
  await page.getByRole('button', { name: 'Swap with…' }).click()
  await page.locator('.stage [data-id="2e"]').click({ position: { x: 20, y: 120 } })
  expect(changed(before, await looks(page))).toEqual(['2d', '2d-1', '2d-2', '2e', '2e-1', '2e-2'])
  await page.keyboard.press('Control+z')
  expect(changed(before, await looks(page))).toEqual([])
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Layout 2' }).click()
  await expect(page.locator('.stage [data-of="panel"]')).toHaveCount(5)
  await page.keyboard.press('Control+z')
  expect(changed(before, await looks(page))).toEqual([])
})

for (const [name, key] of [['OpenAI', OPENAI], ['Google', GOOGLE]] as const) {
  test(`from a story to a printed comic with ${name}`, async ({ page }) => {
    const asked = await standIn(page)
    await page.goto('/')
    await page.getByRole('button', { name: 'New comic' }).click()
    await page.getByLabel('Your story').fill(STORY)
    await page.getByRole('button', { name: /^Have the pictures drawn/ }).click()
    await page.getByLabel('Key', { exact: true }).fill(key)
    await page.getByRole('button', { name: 'Use this key' }).click()
    await page.getByRole('button', { name: /^Make the pages, about \$0\.0/ }).click()
    await expect(page.getByRole('heading', { name: 'People and look' })).toBeVisible()
    expect(asked.filter((a) => a.kind === 'picture')).toHaveLength(0)

    await page.getByRole('button', { name: /^Draw 7 pictures and 2 people, about \$0\.\d\d$/ }).click()
    await expect(page.locator('.drawbar')).toHaveCount(0, { timeout: 20_000 })
    const pictures = asked.filter((a) => a.kind === 'picture')
    expect(pictures).toHaveLength(9)
    // The people are drawn first, and then handed in with every panel that they are in.
    expect(pictures.slice(0, 2).every((p) => p.prompt.startsWith('Reference picture') && p.references === 0)).toBe(true)
    const both = pictures.find((p) => p.prompt.includes('sits on the step'))!
    expect(both.references).toBeGreaterThanOrEqual(2)
    expect(both.prompt).toContain('Picture 1 shows The fox. Picture 2 shows Nell.')
    expect(both.prompt).toContain('red plaits')

    await go(page, 'Print')
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save the booklet' }).click()])
    expect(file.suggestedFilename()).toBe('the-fox-and-the-kettle-booklet.pdf')
    const pdf = readFileSync(await file.path()).toString('latin1')
    expect(pdf.match(/\/Subtype \/Image/g)).toHaveLength(7)
    expect(pdf).toContain('/Count 2 ')
  })
}

test('what goes wrong at the company is said in words, and nothing is lost', async ({ page }) => {
  const credit = { status: 429, error: { type: 'insufficient_quota', code: 'credit_balance_exhausted', message: 'You ran out.' } }
  let empty = true
  const asked = await standIn(page, {
    picture: (n, prompt) => {
      if (empty && n > 3) return credit
      if (n === 2) return { status: 429, error: { type: 'rate_limit_error', code: 'rate_limit_exceeded', message: 'Slow down' }, headers: { 'retry-after': '1' } }
      return prompt.includes('looks back over') ? { status: 400, error: { type: 'image_generation_user_error', code: 'moderation_blocked' } } : null
    },
  })
  await page.goto('/')
  await page.evaluate((k) => sessionStorage.setItem('stripsmith.key', k), OPENAI)
  await page.reload()
  await page.getByRole('button', { name: 'New comic' }).click()
  await page.getByLabel('Your story').fill(STORY)
  await page.getByRole('button', { name: /^Make the pages/ }).click()
  await page.getByRole('button', { name: /^Draw 7 pictures/ }).click()
  await expect(page.getByText('The OpenAI account has no credit left.').first()).toBeVisible({ timeout: 20_000 })
  // An empty account is not asked again and again.
  expect(asked.filter((a) => a.kind === 'picture').length).toBeLessThanOrEqual(7)
  empty = false
  await page.getByRole('button', { name: /^Try again, about \$0\.\d\d$/ }).click()
  await expect(page.getByText('OpenAI will not draw this. Change what one sees, and try again.').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('Page 3, panel 3: OpenAI will not draw this.')).toBeVisible()
  await expect(page.locator('.rail image')).toHaveCount(6)
})

test('a picture that was paid for survives undo, and Stop lets the ordered ones arrive', async ({ page }) => {
  const asked = await standIn(page, { slow: 1300 })
  await page.goto('/')
  await page.evaluate((k) => sessionStorage.setItem('stripsmith.key', k), OPENAI)
  await page.reload()
  await page.getByRole('button', { name: 'New comic' }).click()
  await page.getByLabel('Your story').fill(STORY)
  await page.getByRole('button', { name: /^Make the pages/ }).click()
  await page.getByRole('button', { name: 'Page 2', exact: true }).click()
  await page.getByRole('button', { name: /^Draw 7 pictures/ }).click()
  await expect(page.locator('.rail image').first()).toBeVisible({ timeout: 10_000 })
  await drag(page, '.stage [data-of="words"]', 20, 20)
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.locator('.drawbar progress')).toHaveCount(0, { timeout: 10_000 })
  const arrived = await page.locator('.rail image').count()
  // Every picture that was ordered is there. Two of them are the people.
  expect(arrived).toBe(asked.filter((a) => a.kind === 'picture').length - 2)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled()
  expect(await page.locator('.rail image').count()).toBe(arrived)
})

test('without a key: own pictures, a copy, and the copy opened again', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'New comic' }).click()
  await page.getByLabel('Your story').fill(STORY)
  await page.getByRole('button', { name: 'Make the pages' }).click()
  await page.getByRole('button', { name: 'Page 2', exact: true }).click()
  await page.locator('.stage [data-of="panel"]').first().click({ position: { x: 12, y: 60 } })
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'My own picture' }).first().click()])
  await chooser.setFiles({ name: 'drawing.png', mimeType: 'image/png', buffer: png(300, 200, 3) })
  await expect(page.locator('.stage image')).toHaveCount(1)
  await go(page, 'Print')
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a copy' }).click()])
  const [again] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Open a copy' }).click()])
  await again.setFiles({ name: 'copy.stripsmith', mimeType: 'application/zip', buffer: readFileSync(await file.path()) })
  await expect(page.locator('.reading')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.spread image')).toHaveCount(1)
})

test.describe('with a finger', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('a balloon follows the finger up and down, and a tap low on the page changes nothing', async ({ page, context }) => {
    await page.goto('/')
    await go(page, 'Change')
    await page.getByRole('button', { name: 'Next page' }).click()
    const touch = await context.newCDPSession(page)
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number, y?: number): Promise<unknown> => touch.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined || y === undefined ? [] : [{ x, y }] })
    const middle = async (what: string): Promise<[number, number]> => {
      const b = (await page.locator(what).boundingBox())!
      return [b.x + b.width / 2, b.y + b.height / 3]
    }
    const low = '.stage [data-id="2e-2"]'
    await page.locator(low).scrollIntoViewIfNeeded()
    const [x, y] = await middle(low)
    const scrolled = await page.evaluate(() => scrollY)
    await send('touchStart', x, y)
    for (let i = 1; i <= 6; i++) await send('touchMove', x, y - i * 8)
    await send('touchEnd')
    const [, moved] = await middle(low)
    // Not quite the 48 of the finger, because the tail grows.
    expect(y - moved).toBeGreaterThan(36)
    expect(await page.evaluate(() => scrollY)).toBe(scrolled)
    await expect(page.locator('.inspector.open')).toHaveCount(0)

    await send('touchStart', x, moved)
    await send('touchEnd')
    await expect(page.getByRole('button', { name: 'Says', pressed: true })).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Words' })).toHaveValue('Straight past the *rocks.*')
  })
})
