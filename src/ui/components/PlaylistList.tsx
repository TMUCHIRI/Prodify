import * as React from 'react';
import { SpotifyTrack } from '../../types/SpotifyTypes';

interface PlaylistListProps {
    tracks: SpotifyTrack[];
    isLoading: boolean;
}

export const PlaylistList: React.FC<PlaylistListProps> = ({ tracks, isLoading }) => {
    if (isLoading) {
        return (
            <div style={{ textAlign: 'center', padding: '20px' }}>
                <div>Loading recommendations...</div>
            </div>
        );
    }

    if (tracks.length === 0) {
        return (
            <div style={{ textAlign: 'center', padding: '20px', color: 'var(--vscode-descriptionForeground)' }}>
                <p>No recommendations available. Start coding to get personalized playlist suggestions!</p>
            </div>
        );
    }

    const handleTrackClick = (track: SpotifyTrack) => {
        if (track.external_urls.spotify) {
            // Open in browser
            window.open(track.external_urls.spotify, '_blank');
        }
    };

    return (
        <div style={{ marginTop: '10px' }}>
            <div style={{ fontSize: '12px', color: 'var(--vscode-descriptionForeground)', marginBottom: '10px' }}>
                {tracks.length} tracks recommended
            </div>
            <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {tracks.map((track) => (
                    <div
                        key={track.id}
                        onClick={() => handleTrackClick(track)}
                        style={{
                            padding: '10px',
                            marginBottom: '8px',
                            backgroundColor: 'var(--vscode-list-hoverBackground)',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            transition: 'background-color 0.2s'
                        }}
                        onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) => {
                            e.currentTarget.style.backgroundColor = 'var(--vscode-list-activeSelectionBackground)';
                        }}
                        onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) => {
                            e.currentTarget.style.backgroundColor = 'var(--vscode-list-hoverBackground)';
                        }}
                    >
                        <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>{track.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--vscode-descriptionForeground)' }}>
                            {track.artists.map(a => a.name).join(', ')}
                        </div>
                        {track.album.images && track.album.images.length > 0 && (
                            <img
                                src={track.album.images[track.album.images.length - 1].url}
                                alt={track.album.name}
                                style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '4px',
                                    marginTop: '8px'
                                }}
                            />
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

