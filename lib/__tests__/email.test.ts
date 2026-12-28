/**
 * @jest-environment node
 */

/**
 * sendFeedbackEmail (CONTACT-02, CONTACT-03; D-02, D-04). The route answers
 * `send-failed` only when this function rejects, and the Resend SDK doesn't
 * throw when a send fails: it returns `{ data: null, error }`. So the real SDK
 * runs here and only `fetch` is replaced. A mock of the SDK would pass even if
 * an update changed how it reports a failure.
 */

import { sendFeedbackEmail } from '@/lib/email';

const VISITOR = {
  name: 'Private Visitor',
  email: 'private.visitor@example.org',
  message: 'A confidential message body for Tim.',
};

const DATA = { ...VISITOR, timestamp: '2026-12-28T10:00:00.000Z', ip: '192.0.2.1' };

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

const fetchMock = jest.fn<typeof fetch>();
const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

const ENV = { ...process.env };
const realFetch = globalThis.fetch;

beforeEach(() => {
  fetchMock.mockReset();
  consoleErrorSpy.mockClear();
  globalThis.fetch = fetchMock;
  process.env.RESEND_API_KEY = 're_test_key';
  process.env.FEEDBACK_RECIPIENT_EMAIL = 'recipient@example.com';
  process.env.FEEDBACK_FROM_EMAIL = 'noreply@example.com';
});

afterAll(() => {
  globalThis.fetch = realFetch;
  process.env = ENV;
  consoleErrorSpy.mockRestore();
});

/** Everything passed to console.error so far, as one text. */
const logged = () => consoleErrorSpy.mock.calls.flat().map(String).join(' ');

describe('sendFeedbackEmail', () => {
  test('resolves when Resend accepts the email, and sends it once', async () => {
    fetchMock.mockResolvedValue(json(200, { id: 'email-id' }));

    await expect(sendFeedbackEmail(DATA)).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(body).toMatchObject({
      from: 'noreply@example.com',
      to: 'recipient@example.com',
      reply_to: VISITOR.email,
    });
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  // The message repeats the visitor's text, as a real one can (D-04)
  const echo = `Invalid: ${VISITOR.name} ${VISITOR.email} ${VISITOR.message}`;

  test.each([
    ['a refused API key', 401, 'invalid_api_key'],
    ['a sender domain that is not verified', 403, 'validation_error'],
    ['a used-up quota', 429, 'daily_quota_exceeded'],
    ['an error at Resend', 500, 'internal_server_error'],
  ])('rejects on %s and logs only the error name', async (_case, status, name) => {
    fetchMock.mockImplementation(async () => json(status, { statusCode: status, name, message: echo }));

    await expect(sendFeedbackEmail(DATA)).rejects.toThrow('Failed to send feedback email');

    expect(logged()).toContain(name);
    for (const text of Object.values(VISITOR)) expect(logged()).not.toContain(text);
  });

  test('rejects when the network is down', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    await expect(sendFeedbackEmail(DATA)).rejects.toThrow('Failed to send feedback email');

    expect(consoleErrorSpy).toHaveBeenCalled();
    for (const text of Object.values(VISITOR)) expect(logged()).not.toContain(text);
  });
});
