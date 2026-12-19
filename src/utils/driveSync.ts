// Real Google Drive v3 client using client-side OAuth Bearer token (drive.file scope)

export interface DriveBackupFile {
  id: string;
  name: string;
  modifiedTime: string;
  size?: string;
  webViewLink?: string;
}

const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';

export async function listDriveBackups(accessToken: string): Promise<DriveBackupFile[]> {
  const q = encodeURIComponent(
    "name contains 'SmartPlan2_' and mimeType='application/json' and trashed=false"
  );
  const fields = encodeURIComponent('files(id,name,modifiedTime,size,webViewLink)');
  const res = await fetch(
    `${DRIVE_FILES_URL}?q=${q}&fields=${fields}&orderBy=modifiedTime%20desc&pageSize=25`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Không thể tải danh sách file Google Drive (HTTP ${res.status}): ${errText.slice(0, 120)}`);
  }
  const data = await res.json();
  return Array.isArray(data.files) ? data.files : [];
}

export async function uploadDriveBackup(
  accessToken: string,
  fileName: string,
  payload: unknown,
  existingFileId?: string
): Promise<DriveBackupFile> {
  const boundary = 'smartplan2_drive_boundary_' + Date.now();
  const metadata = {
    name: fileName,
    mimeType: 'application/json',
  };
  const jsonContent = JSON.stringify(payload);
  const multipartBody = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    jsonContent,
    `--${boundary}--`,
  ].join('\r\n');

  const url = existingFileId
    ? `${DRIVE_UPLOAD_URL}/${encodeURIComponent(existingFileId)}?uploadType=multipart&fields=id,name,modifiedTime,size,webViewLink`
    : `${DRIVE_UPLOAD_URL}?uploadType=multipart&fields=id,name,modifiedTime,size,webViewLink`;

  const res = await fetch(url, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Lỗi đồng bộ lên Google Drive (HTTP ${res.status}): ${errText.slice(0, 140)}`);
  }

  return (await res.json()) as DriveBackupFile;
}

export async function downloadDriveBackup<T = Record<string, unknown>>(
  accessToken: string,
  fileId: string
): Promise<T> {
  const res = await fetch(`${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}?alt=media`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    throw new Error(`Không thể tải bản sao lưu từ Google Drive (HTTP ${res.status}).`);
  }
  return (await res.json()) as T;
}

export async function deleteDriveBackup(accessToken: string, fileId: string): Promise<void> {
  const res = await fetch(`${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok && res.status !== 204) {
    throw new Error(`Không thể xóa file trên Google Drive (HTTP ${res.status}).`);
  }
}
