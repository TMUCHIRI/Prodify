module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    roots: ['<rootDir>/src'],
    testMatch: ['**/__tests__/**/*.test.ts'],
    collectCoverageFrom: [
        'src/**/*.ts',
        '!src/**/*.d.ts',
        '!src/**/__tests__/**',
        '!src/ui/**'
    ],
    moduleNameMapper: {
        '^vscode$': '<rootDir>/src/__tests__/mocks/vscode.ts'
    },
    globals: {
        'ts-jest': {
            tsconfig: {
                module: 'commonjs'
            }
        }
    }
};




