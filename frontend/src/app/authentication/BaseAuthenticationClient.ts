import type {
    AuthenticationClient,
    AuthenticationListener,
    AuthenticationRedirectOptions,
    AuthenticationSnapshot,
} from './AuthenticationClient';

export abstract class BaseAuthenticationClient implements AuthenticationClient {
    private snapshot: AuthenticationSnapshot;

    private readonly listeners = new Set<AuthenticationListener>();
    
    private initializationPromise: Promise<void> | null = null;

    protected constructor(snapshot: AuthenticationSnapshot) {
        this.snapshot = snapshot;
    }

    initialize(): Promise<void> {
        if (this.initializationPromise === null) {
            this.initializationPromise = this.initializeClient();        
        }
        return this.initializationPromise;

    }
    protected abstract initializeClient(): Promise<void>;

    getSnapshot = (): AuthenticationSnapshot => {
        return this.snapshot;
    };

    subscribe = (
        listener: AuthenticationListener,
    ): (() => void) => {
        this.listeners.add(listener);

        return () => {
            this.listeners.delete(listener);
        };
    };

    protected publish(
        snapshot: AuthenticationSnapshot,
    ): void {
        this.snapshot = snapshot;

        for (const listener of this.listeners) {
            listener(snapshot);
        }
    }

    handleUnauthorized(_headers: Headers): void {
        this.expireSession();
    }

    protected expireSession(): void {
        this.publish({ ...this.snapshot, authenticated: false, identity: null });
    }

    abstract login(
        options?: AuthenticationRedirectOptions,
    ): Promise<void>;

    abstract logout(
        options?: AuthenticationRedirectOptions,
    ): Promise<void>;

    abstract authorizeRequest(
        headers: Headers,
    ): Promise<void>;

}
