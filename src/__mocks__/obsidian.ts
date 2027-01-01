import * as momentImpl from 'moment';

export class TAbstractFile {
  public path!: string;
}
export class TFile extends TAbstractFile {
  public basename!: string;
}
export class TFolder extends TAbstractFile {
  public children: TAbstractFile[] = [];
}

/**
 * An in-memory vault, covering only what obsidian-daily-notes-interface uses
 */
export class Vault {
  private files: Record<string, TAbstractFile> = {};

  constructor() {
    this.add(new TFolder(), '/');
  }

  static recurseChildren(root: TFolder, cb: (file: TAbstractFile) => any) {
    cb(root);
    root.children.forEach((child) =>
      child instanceof TFolder ? Vault.recurseChildren(child, cb) : cb(child)
    );
  }

  getAbstractFileByPath(path: string): TAbstractFile | null {
    return this.files[path] ?? null;
  }

  async create(path: string): Promise<TFile> {
    if (this.files[path]) {
      throw new Error('File already exists.');
    }
    const file = new TFile();
    file.basename = path.split('/').pop()!.replace(/\.md$/, '');
    return this.add(file, path);
  }

  async createFolder(path: string): Promise<TFolder> {
    const parent = path.split('/').slice(0, -1).join('/');
    if (parent && !this.files[parent]) {
      await this.createFolder(parent);
    }
    return this.add(new TFolder(), path);
  }

  private add<T extends TAbstractFile>(file: T, path: string): T {
    const parent = this.files[path.split('/').slice(0, -1).join('/') || '/'];
    file.path = path;
    this.files[path] = file;
    (parent as TFolder | undefined)?.children.push(file);
    return file;
  }
}

export class Notice {}

export const normalizePath = (path: string) =>
  path.replace(/\/+/g, '/').replace(/^\/|\/$/g, '') || '/';

export const moment = momentImpl;
