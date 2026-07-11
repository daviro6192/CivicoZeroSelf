import { InMemoryStorageService } from '../in-memory-storage.service';

describe('InMemoryStorageService', () => {
  let storage: InMemoryStorageService;

  beforeEach(() => {
    storage = new InMemoryStorageService();
  });

  it('stores and retrieves a buffer with same content', async () => {
    const data = Buffer.from('hello civicozero');
    await storage.put('docs/foo.txt', data, 'text/plain');
    const result = await storage.get('docs/foo.txt');
    expect(result.equals(data)).toBe(true);
  });

  it('returns a copy on put so external mutations do not affect storage', async () => {
    const data = Buffer.from([1, 2, 3]);
    await storage.put('k', data, 'application/octet-stream');
    data[0] = 99;
    const result = await storage.get('k');
    expect(result[0]).toBe(1);
  });

  it('exists returns true after put and false after delete', async () => {
    await storage.put('k', Buffer.from('x'), 'text/plain');
    expect(await storage.exists('k')).toBe(true);
    await storage.delete('k');
    expect(await storage.exists('k')).toBe(false);
  });

  it('throws when getting a missing key', async () => {
    await expect(storage.get('missing')).rejects.toThrow('Object missing not found');
  });

  it('reset clears all stored objects', async () => {
    await storage.put('a', Buffer.from('a'), 'text/plain');
    await storage.put('b', Buffer.from('b'), 'text/plain');
    storage.reset();
    expect(await storage.exists('a')).toBe(false);
    expect(await storage.exists('b')).toBe(false);
  });
});
