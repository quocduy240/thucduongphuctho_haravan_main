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
      if (parsed.pathname === `/drive/v3/files/${DEFAULT_DRIVE_ROOT_FOLDER_ID}`) {
        return new Response(
          JSON.stringify({
            id: DEFAULT_DRIVE_ROOT_FOLDER_ID,
            name: 'Thu_Vien_Sach_Thuc_Duong',
            mimeType: 'application/vnd.google-apps.folder',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const q = parsed.searchParams.get('q') || '';

      if (q.includes(`'${DEFAULT_DRIVE_ROOT_FOLDER_ID}' in parents`)) {
        return new Response(
          JSON.stringify({
            files: [
              {
                id: 'folder_book_02_id',
                name: '02_Canh_Duong_Sinh',
                mimeType: 'application/vnd.google-apps.folder',
              },
              {
                id: 'folder_book_01_id',
                name: '01_Thuc_Duong_Phuc_Tho',
                mimeType: 'application/vnd.google-apps.folder',
              },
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

    assert.equal(result.foldersScanned, 2);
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

  it('recursively scans nested category folders, nested version subfolders, Drive shortcuts, and direct root PDFs', async () => {
    const fetchMock: typeof fetch = async (urlInput) => {
      const parsed = new URL(String(urlInput));

      if (parsed.pathname === `/drive/v3/files/${DEFAULT_DRIVE_ROOT_FOLDER_ID}`) {
        return new Response(
          JSON.stringify({
            id: DEFAULT_DRIVE_ROOT_FOLDER_ID,
            name: 'Thu_Vien_Goc',
            mimeType: 'application/vnd.google-apps.folder',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (parsed.pathname === '/drive/v3/files/target_pdf_shortcut_id') {
        return new Response(
          JSON.stringify({
            id: 'target_pdf_shortcut_id',
            name: 'cam_nang_duong_sinh_v3.pdf',
            mimeType: 'application/pdf',
            size: '3145728',
            modifiedTime: '2026-04-01T00:00:00.000Z',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const q = parsed.searchParams.get('q') || '';

      if (q.includes(`'${DEFAULT_DRIVE_ROOT_FOLDER_ID}' in parents`)) {
        return new Response(
          JSON.stringify({
            files: [
              // Category folder containing numbered book folders
              {
                id: 'cat_dinh_duong_id',
                name: 'Dinh Dưỡng Chữa Lành',
                mimeType: 'application/vnd.google-apps.folder',
              },
              // Shortcut to a book folder
              {
                id: 'shortcut_book_03_wrapper',
                name: '03_Cam_Nang_Duong_Sinh',
                mimeType: 'application/vnd.google-apps.shortcut',
                shortcutDetails: {
                  targetId: 'folder_book_03_target',
                  targetMimeType: 'application/vnd.google-apps.folder',
                },
              },
              // Direct PDF placed directly inside root
              {
                id: 'direct_root_pdf_04_id',
                name: '04_Huong_Dan_Nhanh_v1.pdf',
                mimeType: 'application/pdf',
                size: '256000',
                modifiedTime: '2026-01-20T00:00:00.000Z',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (q.includes(`'cat_dinh_duong_id' in parents`)) {
        return new Response(
          JSON.stringify({
            files: [
              {
                id: 'nested_book_01_id',
                name: '01_Gao_Lut_Muoi_Me',
                mimeType: 'application/vnd.google-apps.folder',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (q.includes(`'nested_book_01_id' in parents`)) {
        return new Response(
          JSON.stringify({
            files: [
              {
                id: 'nested_pdf_01_v2_id',
                name: 'gao_lut_v2.pdf',
                mimeType: 'application/pdf',
                size: '1200000',
                modifiedTime: '2026-03-10T00:00:00.000Z',
              },
              // Nested subfolder containing older PDF version
              {
                id: 'nested_ver_subfolder_id',
                name: 'ban_cu_v1',
                mimeType: 'application/vnd.google-apps.folder',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (q.includes(`'nested_ver_subfolder_id' in parents`)) {
        return new Response(
          JSON.stringify({
            files: [
              {
                id: 'nested_pdf_01_v1_id',
                name: 'gao_lut_v1.pdf',
                mimeType: 'application/pdf',
                size: '900000',
                modifiedTime: '2025-10-01T00:00:00.000Z',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (q.includes(`'folder_book_03_target' in parents`)) {
        return new Response(
          JSON.stringify({
            files: [
              {
                id: 'shortcut_pdf_03_wrapper',
                name: 'cam_nang_duong_sinh_v3.pdf',
                mimeType: 'application/vnd.google-apps.shortcut',
                shortcutDetails: {
                  targetId: 'target_pdf_shortcut_id',
                  targetMimeType: 'application/pdf',
                },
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
      apiKey: 'test-api-key',
      fetchImpl: fetchMock,
    });

    assert.equal(result.foldersScanned, 4);
    assert.equal(result.books.length, 3);

    // Book 01: nested inside category folder + merged version from nested subfolder
    assert.equal(result.books[0].folderCode, '01');
    assert.equal(result.books[0].category, 'Dinh Dưỡng Chữa Lành');
    assert.equal(result.books[0].versions.length, 2);
    assert.equal(result.books[0].versions[0].versionLabel, 'v2');
    assert.equal(result.books[0].versions[1].versionLabel, 'v1');

    // Book 03: resolved via folder shortcut + PDF shortcut targetId
    assert.equal(result.books[1].folderCode, '03');
    assert.equal(result.books[1].versions.length, 1);
    assert.equal(result.books[1].versions[0].driveFileId, 'target_pdf_shortcut_id');
    assert.equal(result.books[1].versions[0].versionLabel, 'v3');
    assert.equal(result.books[1].versions[0].fileSizeBytes, 3145728);

    // Book 04: standalone direct root PDF
    assert.equal(result.books[2].folderCode, '04');
    assert.equal(result.books[2].versions.length, 1);
    assert.equal(result.books[2].versions[0].driveFileId, 'direct_root_pdf_04_id');
  });

  it('throws an explicit Vietnamese sharing error instead of silently returning 0 books when API key hits a restricted folder', async () => {
    const fetchMock: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          error: { code: 404, message: `File not found: ${DEFAULT_DRIVE_ROOT_FOLDER_ID}.` },
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );

    await assert.rejects(
      () =>
        scanGoogleDriveBookLibrary({
          rootFolderId: DEFAULT_DRIVE_ROOT_FOLDER_ID,
          apiKey: 'test-api-key',
          fetchImpl: fetchMock,
        }),
      (err: unknown) => {
        assert.ok(err instanceof Error);
        assert.match(err.message, /Bị hạn chế/);
        assert.match(err.message, /Bất kỳ ai có đường liên kết/);
        return true;
      }
    );
  });

  it('invokes fetch without binding `this` to an internal params object (prevents Cloudflare Workers Illegal invocation)', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = function strictWorkerFetch(this: unknown, urlInput: RequestInfo | URL) {
      if (this !== undefined && this !== globalThis) {
        throw new TypeError('Illegal invocation: function called with incorrect `this` reference.');
      }
      const urlStr = String(urlInput);
      if (urlStr.includes(`/files/${DEFAULT_DRIVE_ROOT_FOLDER_ID}?`)) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: DEFAULT_DRIVE_ROOT_FOLDER_ID,
              name: 'Root',
              mimeType: 'application/vnd.google-apps.folder',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        );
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
