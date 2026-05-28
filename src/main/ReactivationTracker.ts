type WpCliFn = (siteId: string, args: string[]) => Promise<string | null>;

export class ReactivationTracker {
  private queues: Map<string, string[]> = new Map();

  constructor(private readonly wpCli: WpCliFn) {}

  queue(siteId: string, plugin: string): void {
    const list = this.queues.get(siteId) ?? [];
    list.push(plugin);
    this.queues.set(siteId, list);
  }

  pending(siteId: string): string[] {
    return this.queues.get(siteId) ?? [];
  }

  async reactivateAll(siteId: string): Promise<void> {
    const plugins = this.queues.get(siteId) ?? [];
    this.queues.set(siteId, []);
    for (const plugin of plugins) {
      try {
        await this.wpCli(siteId, ['plugin', 'activate', plugin]);
      } catch {
        // best effort
      }
    }
  }
}
