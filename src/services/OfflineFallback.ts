import { SpotifyTrack } from '../types/SpotifyTypes';
import { FlowState } from '../types/FlowState';

export interface OfflinePlaylist {
    id: string;
    name: string;
    description: string;
    tracks: SpotifyTrack[];
    flowState: FlowState;
}

// ---------------------------------------------------------------------------
// Helper to build a minimal SpotifyTrack shape for offline use
// ---------------------------------------------------------------------------
function offlineTrack(
    id: string,
    name: string,
    artistName: string,
    albumName: string,
    spotifyUrl: string
): SpotifyTrack {
    return {
        id,
        name,
        artists: [{ id: artistName, name: artistName, external_urls: { spotify: '' } }],
        album: { id: albumName, name: albumName, images: [] },
        external_urls: { spotify: spotifyUrl },
        preview_url: null,
        duration_ms: 0
    };
}

// ---------------------------------------------------------------------------
// DEEP FOCUS — ambient / instrumental / lo-fi
// ---------------------------------------------------------------------------
const deepFocusAmbientTracks: SpotifyTrack[] = [
    offlineTrack('4iV5W9uYEdYUVa79Axb7Rh', 'Intro', 'The xx', 'xx', 'https://open.spotify.com/track/4iV5W9uYEdYUVa79Axb7Rh'),
    offlineTrack('5XkBiOr5XaxyXvLwrOi3xM', 'Music For Airports', 'Brian Eno', 'Ambient 1', 'https://open.spotify.com/track/5XkBiOr5XaxyXvLwrOi3xM'),
    offlineTrack('3hRV0jL3vUpRrcy398teAU', 'Awake', 'Tycho', 'Awake', 'https://open.spotify.com/track/3hRV0jL3vUpRrcy398teAU'),
    offlineTrack('0OFDEHkFkMkHIBMfWDWFaE', 'Epoch', 'Tycho', 'Epoch', 'https://open.spotify.com/track/0OFDEHkFkMkHIBMfWDWFaE'),
    offlineTrack('2gNfxysfBRfl9LC0oLWMnL', 'Glassy Sky', 'Hiroyuki Sawano', 'Tokyo Ghoul:re', 'https://open.spotify.com/track/2gNfxysfBRfl9LC0oLWMnL')
];

const deepFocusLoFiTracks: SpotifyTrack[] = [
    offlineTrack('0OVVZ6yTzLGWtMFblS3jGH', 'chill beats to code to', 'Lofi Girl', 'Coffee Shop', 'https://open.spotify.com/track/0OVVZ6yTzLGWtMFblS3jGH'),
    offlineTrack('3e9HZxeyfWwjeyPAMmWSSQ', 'Snowfall', 'Øneheart', 'Snowfall', 'https://open.spotify.com/track/3e9HZxeyfWwjeyPAMmWSSQ'),
    offlineTrack('3TGRqZ0a2l1LRblBkJoaDx', 'lofi hip hop radio', 'ChilledCow', 'Beats To Study', 'https://open.spotify.com/track/3TGRqZ0a2l1LRblBkJoaDx'),
    offlineTrack('6sFIWsNpZYqfjUpaCgueju', 'Leave', 'Novo Amor', 'Bathing Beach', 'https://open.spotify.com/track/6sFIWsNpZYqfjUpaCgueju'),
    offlineTrack('11dFghVXANMlKmJXsNCbNl', 'City of Stars', 'Justin Hurwitz', 'La La Land', 'https://open.spotify.com/track/11dFghVXANMlKmJXsNCbNl')
];

// ---------------------------------------------------------------------------
// ACTIVE — indie / upbeat electronic
// ---------------------------------------------------------------------------
const activeIndieTracks: SpotifyTrack[] = [
    offlineTrack('3AJwUDP919kvQ9QcozQPxg', 'Pumped Up Kicks', 'Foster The People', 'Torches', 'https://open.spotify.com/track/3AJwUDP919kvQ9QcozQPxg'),
    offlineTrack('1mea3bSkSGXuIRvnydlB5b', 'Ribs', 'Lorde', 'Pure Heroine', 'https://open.spotify.com/track/1mea3bSkSGXuIRvnydlB5b'),
    offlineTrack('2Fxmhks0livQYpUoaIoqNI', 'Electric Feel', 'MGMT', 'Oracular Spectacular', 'https://open.spotify.com/track/2Fxmhks0livQYpUoaIoqNI'),
    offlineTrack('6K4t31amVTZDgR3sKmwUJJ', 'Africa', 'TOTO', 'Toto IV', 'https://open.spotify.com/track/6K4t31amVTZDgR3sKmwUJJ'),
    offlineTrack('6elf5oBL6oiDCqUfYkNFGe', 'Take On Me', 'a-ha', 'Hunting High and Low', 'https://open.spotify.com/track/6elf5oBL6oiDCqUfYkNFGe')
];

const activeElectronicTracks: SpotifyTrack[] = [
    offlineTrack('7qiZfU4dY1lWllzX7mPBI3', 'Shape of You', 'Ed Sheeran', 'Divide', 'https://open.spotify.com/track/7qiZfU4dY1lWllzX7mPBI3'),
    offlineTrack('0gplL1WMoJ6iYaPgMCL0gX', 'Strobe', 'deadmau5', 'For Lack of a Better Name', 'https://open.spotify.com/track/0gplL1WMoJ6iYaPgMCL0gX'),
    offlineTrack('2RGUEsOFTVRb3HJiHyhvEW', 'Midnight City', 'M83', 'Hurry Up, We\'re Dreaming', 'https://open.spotify.com/track/2RGUEsOFTVRb3HJiHyhvEW'),
    offlineTrack('5ghIJDpPoe3CfHMGu71E6T', 'Get Lucky', 'Daft Punk', 'Random Access Memories', 'https://open.spotify.com/track/5ghIJDpPoe3CfHMGu71E6T'),
    offlineTrack('0DiWol3AO6WpXZgdaAGbwJ', 'One More Time', 'Daft Punk', 'Discovery', 'https://open.spotify.com/track/0DiWol3AO6WpXZgdaAGbwJ')
];

// ---------------------------------------------------------------------------
// IDLE — high-energy rock / pop to break the slump
// ---------------------------------------------------------------------------
const idleRockTracks: SpotifyTrack[] = [
    offlineTrack('7ouMYWpwJ422jRcDASZB7P', 'Knights of Cydonia', 'Muse', 'Black Holes and Revelations', 'https://open.spotify.com/track/7ouMYWpwJ422jRcDASZB7P'),
    offlineTrack('4BP3uh0hCLMHMQhPgDnxsV', 'We Will Rock You', 'Queen', 'News of the World', 'https://open.spotify.com/track/4BP3uh0hCLMHMQhPgDnxsV'),
    offlineTrack('3UM1JzFQnlmELR3dkAFvXu', 'Uprising', 'Muse', 'The Resistance', 'https://open.spotify.com/track/3UM1JzFQnlmELR3dkAFvXu'),
    offlineTrack('0eGsygTp906u18L0Oimnem', 'Eye of the Tiger', 'Survivor', 'Eye of the Tiger', 'https://open.spotify.com/track/0eGsygTp906u18L0Oimnem'),
    offlineTrack('5XeFesFbtLpXzIVDNQP22n', 'Enter Sandman', 'Metallica', 'Metallica', 'https://open.spotify.com/track/5XeFesFbtLpXzIVDNQP22n')
];

const idlePopTracks: SpotifyTrack[] = [
    offlineTrack('4uLU6hMCjMI75M1A2tKUQC', 'Happy', 'Pharrell Williams', 'GIRL', 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC'),
    offlineTrack('3DXncPQOG4VBw3QHh3S817', 'Can\'t Stop the Feeling', 'Justin Timberlake', 'Trolls OST', 'https://open.spotify.com/track/3DXncPQOG4VBw3QHh3S817'),
    offlineTrack('60nZcImufyMA1MKQY3dcCH', 'Uptown Funk', 'Mark Ronson ft. Bruno Mars', 'Uptown Special', 'https://open.spotify.com/track/60nZcImufyMA1MKQY3dcCH'),
    offlineTrack('2bJvI42qe3VIviKkdBEFBS', 'Shake It Off', 'Taylor Swift', '1989', 'https://open.spotify.com/track/2bJvI42qe3VIviKkdBEFBS'),
    offlineTrack('7KXjTSCq5nL1LoYtL7XAwS', 'HUMBLE.', 'Kendrick Lamar', 'DAMN.', 'https://open.spotify.com/track/7KXjTSCq5nL1LoYtL7XAwS')
];

// ---------------------------------------------------------------------------
// TRANSITIONING — mellow indie / alternative to ease between states
// ---------------------------------------------------------------------------
const transitionTracks: SpotifyTrack[] = [
    offlineTrack('5ghIJDpPoe3CfHMGu71E6T', 'Breathe', 'Pink Floyd', 'The Dark Side of the Moon', 'https://open.spotify.com/track/5ghIJDpPoe3CfHMGu71E6T'),
    offlineTrack('0d28khcov6AiegSCpG5TuT', 'Holocene', 'Bon Iver', 'Bon Iver', 'https://open.spotify.com/track/0d28khcov6AiegSCpG5TuT'),
    offlineTrack('3hRV0jL3vUpRrcy398teAU', 'Wait', 'M83', 'Hurry Up, We\'re Dreaming', 'https://open.spotify.com/track/3hRV0jL3vUpRrcy398teAU'),
    offlineTrack('2dpaYNEQHiRxtZbfNsse99', 'Skinny Love', 'Bon Iver', 'For Emma, Forever Ago', 'https://open.spotify.com/track/2dpaYNEQHiRxtZbfNsse99'),
    offlineTrack('0ofHAoxe9vBkTCp2UQIavz', 'Do I Wanna Know?', 'Arctic Monkeys', 'AM', 'https://open.spotify.com/track/0ofHAoxe9vBkTCp2UQIavz')
];

// ---------------------------------------------------------------------------
// Exported playlist map
// ---------------------------------------------------------------------------
export const OFFLINE_PLAYLISTS: Record<FlowState, OfflinePlaylist[]> = {
    [FlowState.DEEP_FOCUS]: [
        {
            id: 'offline-deep-focus-1',
            name: 'Deep Focus - Ambient',
            description: 'Ambient music for deep coding sessions',
            tracks: deepFocusAmbientTracks,
            flowState: FlowState.DEEP_FOCUS
        },
        {
            id: 'offline-deep-focus-2',
            name: 'Deep Focus - Lo-Fi',
            description: 'Lo-fi beats for concentration',
            tracks: deepFocusLoFiTracks,
            flowState: FlowState.DEEP_FOCUS
        }
    ],
    [FlowState.ACTIVE]: [
        {
            id: 'offline-active-1',
            name: 'Active Coding - Indie',
            description: 'Upbeat indie music for active development',
            tracks: activeIndieTracks,
            flowState: FlowState.ACTIVE
        },
        {
            id: 'offline-active-2',
            name: 'Active Coding - Electronic',
            description: 'Electronic beats for coding flow',
            tracks: activeElectronicTracks,
            flowState: FlowState.ACTIVE
        }
    ],
    [FlowState.IDLE]: [
        {
            id: 'offline-idle-1',
            name: 'Energy Boost - Rock',
            description: 'Energetic rock to boost motivation',
            tracks: idleRockTracks,
            flowState: FlowState.IDLE
        },
        {
            id: 'offline-idle-2',
            name: 'Energy Boost - Pop',
            description: 'Upbeat pop music for energy',
            tracks: idlePopTracks,
            flowState: FlowState.IDLE
        }
    ],
    [FlowState.TRANSITIONING]: [
        {
            id: 'offline-transition-1',
            name: 'Transition - Balanced',
            description: 'Balanced music for task transitions',
            tracks: transitionTracks,
            flowState: FlowState.TRANSITIONING
        }
    ]
};

export function getOfflinePlaylists(flowState: FlowState): OfflinePlaylist[] {
    return OFFLINE_PLAYLISTS[flowState] || OFFLINE_PLAYLISTS[FlowState.ACTIVE];
}
