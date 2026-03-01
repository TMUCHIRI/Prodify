export interface SpotifyTokenResponse {
    access_token: string;
    token_type: string;
    expires_in: number;
    refresh_token: string;
    scope: string;
}

export interface SpotifyTrack {
    id: string;
    name: string;
    artists: SpotifyArtist[];
    album: SpotifyAlbum;
    external_urls: {
        spotify: string;
    };
    preview_url: string | null;
    duration_ms: number;
}

export interface SpotifyArtist {
    id: string;
    name: string;
    external_urls: {
        spotify: string;
    };
}

export interface SpotifyAlbum {
    id: string;
    name: string;
    images: Array<{
        url: string;
        height: number;
        width: number;
    }>;
}

export interface SpotifyPlaylist {
    id: string;
    name: string;
    description: string;
    images: Array<{
        url: string;
        height: number;
        width: number;
    }>;
    tracks: {
        total: number;
    };
    external_urls: {
        spotify: string;
    };
    owner: {
        display_name: string;
    };
}

export interface SpotifySearchResponse {
    tracks: {
        items: SpotifyTrack[];
        total: number;
        next: string | null;
    };
}

export interface SpotifyRecentlyPlayedResponse {
    items: Array<{
        track: SpotifyTrack;
        played_at: string;
    }>;
}

export interface SpotifyTopItemsResponse {
    items: Array<SpotifyTrack | SpotifyArtist>;
}

export interface MusicAttributes {
    energy: number; // 0.0 to 1.0
    valence: number; // 0.0 to 1.0 (musical positiveness)
    tempo: number; // BPM
    danceability?: number;
    instrumentalness?: number;
}




