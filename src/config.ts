export const WALRUS_CONFIG = {
  // Testnet configuration
  TESTNET: {
    NETWORK: 'testnet',
    RPC_URL: 'https://fullnode.testnet.sui.io:443',
    // Replace these with your deployed values
    PACKAGE_ID: '0x0', // Update after deployment
    NFT_COUNTER: '0x0', // Update after init call
  },
  // Devnet configuration (optional)
  DEVNET: {
    NETWORK: 'devnet',
    RPC_URL: 'https://fullnode.devnet.sui.io:443',
    PACKAGE_ID: '0x0',
    NFT_COUNTER: '0x0',
  },
  // Mainnet configuration (optional)
  MAINNET: {
    NETWORK: 'mainnet',
    RPC_URL: 'https://fullnode.mainnet.sui.io:443',
    PACKAGE_ID: '0x0',
    NFT_COUNTER: '0x0',
  },
};

// Get current network config
export const getCurrentNetworkConfig = () => {
  return WALRUS_CONFIG.TESTNET; // Default to testnet
};

// Update this to match the NFT contract structure
export const NFT_MINTING_ARGS = {
  EPOCHS: 3, // Store for 3 epochs
  DELETABLE: true, // Allow deletion
  STORAGE_TYPE: 'quilt', // or 'blob'
};
