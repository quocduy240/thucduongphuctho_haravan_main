import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_DRIVE_ROOT_FOLDER_ID,
  extractDriveFolderId,
  isValidDriveId,
  parseBookFolderName,
  parseBookVersionFromFile,
  sanitizePdfFilename,
  scanGoogleDriveBookLibrary,
} from './bookLibraryDrive';

describe('bookLibraryDrive', () => {
  it('extracts folder ID from Google Drive share links and rejects non-Google hosts (SSRF prevention)', () => {
    assert.equal(
      extractDriveFolderId(
        'https://drive.google.com/drive/folders/1a59Nn4UbK20Jz0X8nWf8Jt9OChO0lju1?usp=drive_link'
      ),
      DEFAULT_DRIVE_ROOT_FOLDER_ID
    );

    assert.equal(
      extractDriveFolderId(
        'https://drive.google.com/drive/u/0/folders/1a59Nn4UbK20Jz0X8nWf8Jt9OChO0lju1'
      ),
      DEFAULT_DRIVE_ROOT_FOLDER_ID
    );

    assert.equal(
      extractDriveFolderId(DEFAULT_DRIVE_ROOT_FOLDER_ID),
      DEFAULT_DRIVE_ROOT_FOLDER_ID
    );

    assert.equal(
      extractDriveFolderId(
        'https://evil.example.com/drive/folders/1a59Nn4UbK20Jz0X8nWf8Jt9OChO0lju1'
      ),
      null
    );
    assert.equal(extractDriveFolderId('javascript:alert(1)'), null);
    assert.equal(isValidDriveId('../etc/passwd'), false);
    assert.equal(isValidDriveId('short'), false);
  });

  it('parses numbered book folders (01_ten_sach, 02 - Ten Sach) in order and places unnumbered folders last', () => {
    const f1 = parseBookFolderName('01_thuc_duong_can_ban');
    assert.equal(f1.isNumbered, true);
    assert.equal(f1.bookNumber, 1);
    assert.equal(f1.folderCode, '01');
    assert.equal(f1.title, 'Thuc Duong Can Ban');
    assert.equal(f1.slug, '01-thuc-duong-can-ban');

    const f2 = parseBookFolderName('02 - Ăn Lành Hưởng Phúc Sống Thọ');
    assert.equal(f2.isNumbered, true);
    assert.equal(f2.bookNumber, 2);
    assert.equal(f2.folderCode, '02');
    assert.equal(f2.title, 'Ăn Lành Hưởng Phúc Sống Thọ');
    assert.equal(f2.slug, '02-an-lanh-huong-phuc-song-tho');

    const f3 = parseBookFolderName('12.Cam_Nang_Gao_Lut');
    assert.equal(f3.bookNumber, 12);
    assert.equal(f3.folderCode, '12');

    const unnumbered = parseBookFolderName('Phụ lục thực dưỡng');
    assert.equal(unnumbered.isNumbered, false);
    assert.equal(unnumbered.bookNumber, 9999);
    assert.equal(unnumbered.folderCode, '');
    assert.equal(unnumbered.title, 'Phụ lục thực dưỡng');
  });

  it('ranks semantic, reprint, date, and fallback PDF versions deterministically', () => {
    const v1 = parseBookVersionFromFile({
      name: '01_thuc_duong_v1.0.pdf',
      mimeType: 'application/pdf',
      modifiedTime: '2026-01-10T00:00:00.000Z',
    });
    const v2 = parseBookVersionFromFile({
      name: '01_thuc_duong_v2.1.pdf',
      mimeType: 'application/pdf',
      modifiedTime: '2026-02-10T00:00:00.000Z',
    });
    const reprint = parseBookVersionFromFile({
      name: '01_thuc_duong_tai_ban_3.pdf',
      mimeType: 'application/pdf',
      modifiedTime: '2026-03-01T00:00:00.000Z',
    });
    const dated = parseBookVersionFromFile({
      name: '01_thuc_duong_2026-04-15.pdf',
      mimeType: 'application/pdf',
      modifiedTime: '2026-04-15T00:00:00.000Z',
    });
    const nonPdf = parseBookVersionFromFile({
      name: 'cover.jpg',
      mimeType: 'image/jpeg',
    });

    assert.equal(v1.isPdf, true);
    assert.equal(v1.versionLabel, 'v1.0');
    assert.equal(v2.versionLabel, 'v2.1');
    assert.ok(v2.versionRank > v1.versionRank);
    assert.equal(reprint.versionLabel, 'Tái bản lần 3');
    assert.equal(dated.versionLabel, 'Bản 2026.04.15');
    assert.equal(nonPdf.isPdf, false);
  });

  it('sanitizes PDF filenames against path traversal and header injection', () => {
    assert.equal(sanitizePdfFilename('../../../evil"\r\nfile.pdf'), '.._.._.._evilfile.pdf');
    assert.equal(sanitizePdfFilename('Cam Nang Thuc Duong'), 'Cam Nang Thuc Duong.pdf');
  });

  it('scans numbered Google Drive folders, attaches cover images, and sorts PDF versions newest-first', async () => {
    const fetchMock: typeof fetch = async (urlInput) => {
      const urlStr = String(urlInput);
      assert.ok(urlStr.startsWith('https://www.googleapis.com/drive/v3/files'));

      const parsed = new URL(urlStr);
      const q = parsed.searchParams.get('q') || '';

      if (q.includes(`'${DEFAULT_DRIVE_ROOT_FOLDER_ID}' in parents`)) {
        return new Response(
          JSON.stringify({
            files: [
              { id: 'folder_book_02_id', name: '02_Canh_Duong_Sinh' },
              { id: 'folder_book_01_id', name: '01_Thuc_Duong_Phuc_Tho' },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (q.includes(`'folder_book_01_id' in parents`)) {
        return new Response(
          JSON.stringify({
            files: [
              {
                id: 'file_pdf_01_v1_id',
                name: '01_thuc_duong_v1.pdf',
                mimeType: 'application/pdf',
                size: '1048576',
                modifiedTime: '2025-11-01T00:00:00.000Z',
                md5Checksum: 'aaa111',
              },
              {
                id: 'file_pdf_01_v2_id',
                name: '01_thuc_duong_v2.1.pdf',
                mimeType: 'application/pdf',
                size: '2097152',
                modifiedTime: '2026-03-15T00:00:00.000Z',
                md5Checksum: 'bbb222',
              },
              {
                id: 'file_cover_01_id',
                name: 'cover.jpg',
                mimeType: 'image/jpeg',
                size: '150000',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (q.includes(`'folder_book_02_id' in parents`)) {
        return new Response(
          JSON.stringify({
            files: [
              {
                id: 'file_pdf_02_v1_id',
                name: 'canh_duong_sinh_2026-02.pdf',
                mimeType: 'application/pdf',
                size: '512000',
                modifiedTime: '2026-02-01T00:00:00.000Z',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(JSON.stringify({ files: [] }), { status: 200 });
    };

    const result = await scanGoogleDriveBookLibrary({
      rootFolderId: DEFAULT_DRIVE_ROOT_FOLDER_ID,
      accessToken: 'test-oauth-token',
      fetchImpl: fetchMock,
    });

    assert.equal(result.books.length, 2);
    assert.equal(result.books[0].folderCode, '01');
    assert.equal(result.books[0].coverDriveFileId, 'file_cover_01_id');
    assert.equal(result.books[0].versions.length, 2);
    assert.equal(result.books[0].versions[0].versionLabel, 'v2.1');
    assert.equal(result.books[0].versions[0].isLatest, true);
    assert.equal(result.books[0].versions[1].versionLabel, 'v1');
    assert.equal(result.books[0].versions[1].isLatest, false);

    assert.equal(result.books[1].folderCode, '02');
    assert.equal(result.books[1].versions[0].versionLabel, 'Bản 2026.02');
    assert.equal(result.books[1].versions[0].isLatest, true);
  });

  it('invokes fetch without binding `this` to an internal params object (prevents Cloudflare Workers Illegal invocation)', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = function strictWorkerFetch(this: unknown) {
      if (this !== undefined && this !== globalThis) {
        throw new TypeError('Illegal invocation: function called with incorrect `this` reference.');
      }
      return Promise.resolve(
        new Response(JSON.stringify({ files: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );
    } as typeof fetch;

    try {
      const result = await scanGoogleDriveBookLibrary({
        rootFolderId: DEFAULT_DRIVE_ROOT_FOLDER_ID,
        apiKey: 'test-api-key',
      });
      assert.equal(result.books.length, 0);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
