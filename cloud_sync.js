/**
 * Google Cloud / Google Drive Auto-Sync (Client-Side OAuth2 via Google Identity Services)
 * - Uses narrow `https://www.googleapis.com/auth/drive.file` scope (ONLY accesses files created by this app)
 * - Auto-saves `adak_dialogue_studio.json` to your Google Drive ~1.5s after edits
 * - Supports Pull / Push sync across Phone <-> Desktop seamlessly
 */

const CLIENT_ID_KEY = "adak_gdrive_client_id";
const FILE_ID_KEY = "adak_gdrive_file_id";
const DRIVE_FILENAME = "adak_dialogue_studio.json";
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";

// Optional: once you create a Google Cloud OAuth Web Client ID, you can paste it here
// so every device (phone + desktop) connects in 1 tap without re-entering the Client ID.
export const BAKED_GOOGLE_CLIENT_ID = "";

export class GoogleDriveSync {
  constructor(onStatusChange) {
    this.onStatusChange = onStatusChange || (() => {});
    this.accessToken = null;
    this.tokenExpiry = 0;
    this.tokenClient = null;
    this.fileId = localStorage.getItem(FILE_ID_KEY) || null;
    this.state = "disconnected"; // disconnected | connecting | syncing | synced | error
    this.lastSyncAt = null;
    this.lastError = null;
    this.gisLoaded = false;
  }

  getClientId() {
    return (BAKED_GOOGLE_CLIENT_ID || localStorage.getItem(CLIENT_ID_KEY) || "").trim();
  }

  setClientId(id) {
    const clean = (id || "").trim();
    if (clean) localStorage.setItem(CLIENT_ID_KEY, clean);
    else localStorage.removeItem(CLIENT_ID_KEY);
    this.tokenClient = null;
  }

  isConfigured() {
    return Boolean(this.getClientId());
  }

  isConnected() {
    return Boolean(this.accessToken && Date.now() < this.tokenExpiry - 30_000);
  }

  _setState(state, err = null) {
    this.state = state;
    this.lastError = err;
    this.onStatusChange({
      state: this.state,
      lastSyncAt: this.lastSyncAt,
      lastError: this.lastError,
      configured: this.isConfigured(),
      connected: this.isConnected(),
    });
  }

  async _ensureGisScript() {
    if (window.google?.accounts?.oauth2) {
      this.gisLoaded = true;
      return;
    }
    await new Promise((resolve, reject) => {
      const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
      if (existing) {
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", () => reject(new Error("Failed to load Google Identity script")), { once: true });
        return;
      }
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      s.defer = true;
      s.onload = () => { this.gisLoaded = true; resolve(); };
      s.onerror = () => reject(new Error("Failed to load Google Identity script"));
      document.head.appendChild(s);
    });
  }

  async connect(interactive = true) {
    const clientId = this.getClientId();
    if (!clientId) {
      this._setState("error", "Enter your Google Cloud OAuth Web Client ID first.");
      throw new Error("Missing Google OAuth Client ID");
    }

    this._setState("connecting");
    await this._ensureGisScript();

    return new Promise((resolve, reject) => {
      this.tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: DRIVE_SCOPE,
        callback: (resp) => {
          if (resp.error) {
            this._setState("error", resp.error_description || resp.error);
            reject(new Error(resp.error));
            return;
          }
          this.accessToken = resp.access_token;
          this.tokenExpiry = Date.now() + (Number(resp.expires_in) || 3500) * 1000;
          this._setState("synced");
          resolve(true);
        },
      });
      this.tokenClient.requestAccessToken({ prompt: interactive ? "consent" : "" });
    });
  }

  disconnect() {
    if (this.accessToken && window.google?.accounts?.oauth2) {
      try { window.google.accounts.oauth2.revoke(this.accessToken); } catch {}
    }
    this.accessToken = null;
    this.tokenExpiry = 0;
    this._setState("disconnected");
  }

  async _authFetch(url, opts = {}) {
    if (!this.isConnected()) {
      throw new Error("Google Drive not connected");
    }
    const headers = { ...(opts.headers || {}), Authorization: `Bearer ${this.accessToken}` };
    const res = await fetch(url, { ...opts, headers });
    if (res.status === 401) {
      this.accessToken = null;
      this._setState("disconnected", "Session expired — tap Connect Google Drive to resume.");
      throw new Error("Google session expired");
    }
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`Drive API ${res.status}: ${txt.slice(0, 140)}`);
    }
    return res;
  }

  async findCloudFile() {
    const q = encodeURIComponent(`name='${DRIVE_FILENAME}' and trashed=false`);
    const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime desc&pageSize=1`;
    const res = await this._authFetch(url);
    const data = await res.json();
    const f = data.files?.[0] || null;
    if (f) {
      this.fileId = f.id;
      localStorage.setItem(FILE_ID_KEY, f.id);
    }
    return f;
  }

  async pullScenario() {
    this._setState("syncing");
    try {
      const f = await this.findCloudFile();
      if (!f) {
        this._setState("synced");
        return null;
      }
      const res = await this._authFetch(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`);
      const json = await res.json();
      this.lastSyncAt = new Date();
      this._setState("synced");
      return { data: json, modifiedTime: f.modifiedTime };
    } catch (err) {
      this._setState("error", err.message);
      throw err;
    }
  }

  async saveScenario(scenarioObj) {
    if (!this.isConnected()) return false;
    this._setState("syncing");
    try {
      if (!this.fileId) {
        const existing = await this.findCloudFile();
        if (existing) this.fileId = existing.id;
      }

      const payload = JSON.stringify(scenarioObj, null, 2);
      const boundary = "-------adak314159boundary";
      const metadata = { name: DRIVE_FILENAME, mimeType: "application/json" };
      const body =
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
        JSON.stringify(metadata) +
        `\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n` +
        payload +
        `\r\n--${boundary}--`;

      const url = this.fileId
        ? `https://www.googleapis.com/upload/drive/v3/files/${this.fileId}?uploadType=multipart&fields=id,modifiedTime`
        : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime`;
      const method = this.fileId ? "PATCH" : "POST";

      const res = await this._authFetch(url, {
        method,
        headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
        body,
      });
      const out = await res.json();
      if (out.id) {
        this.fileId = out.id;
        localStorage.setItem(FILE_ID_KEY, out.id);
      }
      this.lastSyncAt = new Date();
      this._setState("synced");
      return true;
    } catch (err) {
      this._setState("error", err.message);
      return false;
    }
  }
}
