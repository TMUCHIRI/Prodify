import * as React from 'react';
import * as ReactDOM from 'react-dom/client';
import App from './App';

console.log('Prodify: index.tsx loaded');

const rootElement = document.getElementById('root');
if (!rootElement) {
    console.error('Prodify: Root element not found!');
    document.body.innerHTML = '<div style="padding: 20px;"><h2>Error</h2><p>Root element not found</p></div>';
} else {
    console.log('Prodify: Creating React root...');
    try {
        const root = ReactDOM.createRoot(rootElement);
        console.log('Prodify: Rendering App component...');
        root.render(React.createElement(App));
        console.log('Prodify: App rendered successfully');
    } catch (error) {
        console.error('Prodify: Error rendering app:', error);
        rootElement.innerHTML = `<div style="padding: 20px;"><h2>Error Rendering App</h2><p>${error}</p></div>`;
    }
}


