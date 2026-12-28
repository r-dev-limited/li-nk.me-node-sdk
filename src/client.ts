import { FetchHttpClient } from './http.js';
import { LinkService } from './linkService.js';
import { CreatedLink, CreateLinkInput, Link, ListedLink, InstallReport, NodeSDKOptions, UpdateLinkInput } from './models.js';

export class LinkMeClient {
    private readonly appKey?: string;
    private readonly linkService: LinkService;
    private readonly http: FetchHttpClient;

    constructor(opts: NodeSDKOptions = {}) {
        const baseUrl = opts?.baseUrl || 'https://li-nk.me';
        const fetchImpl = opts.fetch || (globalThis as any).fetch;
        if (!fetchImpl) throw new Error('fetch is not available; provide opts.fetch in Node <18');
        const http = new FetchHttpClient({ baseUrl, apiKey: opts.apiKey, fetchImpl, requestTimeoutMs: opts.requestTimeoutMs, signal: opts.signal });
        this.appKey = opts.apiKey;
        this.http = http;
        this.linkService = new LinkService(http);
    }

    cancelPendingRequests(): void {
        this.http.cancelPendingRequests();
    }

    async installReport(appId: string, options: {linkId?: string; from?: string; to?: string} = {}): Promise<InstallReport> {
        const query = new URLSearchParams();
        for (const field of ['linkId', 'from', 'to'] as const) if (options[field]) query.set(field, options[field]!);
        return this.http.request<InstallReport>(`/api/apps/${encodeURIComponent(appId)}/install-attribution?${query}`);
    }

    /** Server-only. Authenticate the customer and confirm their invite before binding. */
    async bindInstallAccount(appId: string, continuation: string): Promise<{reference: string}> {
        if (!this.appKey || !appId || !/^[a-f0-9]{48}$/.test(continuation)) throw new Error('Invalid account handoff');
        return this.http.request('/api/install-handoff/v1/account', {
            method: 'POST', redirect: 'error', headers: {'x-app-id':appId, 'x-api-key':this.appKey},
            body: JSON.stringify({continuation}),
        });
    }

    async createLink(input: CreateLinkInput): Promise<CreatedLink> {
        return await this.linkService.createLink(input);
    }

    async getLink(id: string): Promise<Link> {
        return await this.linkService.getLink(id);
    }

    async listLinks(appId: string): Promise<ListedLink[]> {
        return await this.linkService.listLinks(appId);
    }

    async updateLink(id: string, updates: UpdateLinkInput): Promise<Link> {
        return await this.linkService.updateLink(id, updates);
    }

    async deleteLink(id: string): Promise<void> {
        return await this.linkService.deleteLink(id);
    }
}

export default LinkMeClient;
export * from './models.js';
