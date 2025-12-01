import { useState } from 'react';
import '@mysten/dapp-kit/dist/index.css';
import {
  ConnectButton,
  useCurrentAccount,
  useSignAndExecuteTransaction,
} from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';
import { useWalrusUpload } from './hooks/useWalrusUpload';
import { getCurrentNetworkConfig } from './config';
import './App.css';

function App() {
  const currentAccount = useCurrentAccount();
  const { mutate: signAndExecuteTransaction } = useSignAndExecuteTransaction();
  const { uploadImage, isUploading } = useWalrusUpload();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [nftName, setNftName] = useState('');
  const [nftDescription, setNftDescription] = useState('');
  const [isMinting, setIsMinting] = useState(false);
  const [result, setResult] = useState<{
    blobId: string;
    packageId?: string;
    txDigest?: string;
  } | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
    } else {
      alert('Please select a valid image file');
    }
  };

  const handleUploadAndMint = async () => {
    if (!selectedFile || !nftName || !currentAccount) {
      alert('Please select an image, enter NFT name, and connect wallet');
      return;
    }

    try {
      setIsMinting(true);

      // Step 1: Upload to Walrus
      const uploadedBlobId = await uploadImage(selectedFile);
      console.log('Uploaded to Walrus:', uploadedBlobId);

      // Step 2: Get config and prepare mint transaction
      const config = getCurrentNetworkConfig();
      const { PACKAGE_ID, NFT_COUNTER } = config;

      if (PACKAGE_ID === '0x0' || NFT_COUNTER === '0x0') {
        alert('Please update PACKAGE_ID and NFT_COUNTER in src/config.ts');
        setIsMinting(false);
        return;
      }

      const tx = new Transaction();
      tx.moveCall({
        target: `${PACKAGE_ID}::nft::mint_nft`,
        arguments: [
          tx.pure.string(nftName),
          tx.pure.string(nftDescription || 'Walrus NFT'),
          tx.pure.string(uploadedBlobId),
          tx.pure.string('https://walrus.example.com/nft'), // Placeholder image URL
          tx.object(NFT_COUNTER),
        ],
      });

      // Step 3: Sign and execute transaction
      signAndExecuteTransaction(
        { transaction: tx },
        {
          onSuccess: (result) => {
            setResult({
              blobId: uploadedBlobId,
              packageId: PACKAGE_ID,
              txDigest: result.digest,
            });
            setSelectedFile(null);
            setNftName('');
            setNftDescription('');
          },
          onError: (error) => {
            console.error('Transaction failed:', error);
            alert('Failed to mint NFT: ' + error.message);
          },
        }
      );
    } catch (error) {
      console.error('Upload failed:', error);
      const errorMsg = (error as Error).message;
      if (errorMsg.includes('magic word')) {
        alert('WASM Module Error: The Walrus SDK WASM module failed to load. Please refresh the page and try again.');
      } else {
        alert('Failed to upload or mint: ' + errorMsg);
      }
    } finally {
      setIsMinting(false);
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>Walrus NFT Minter</h1>
        <ConnectButton />
      </header>

      <main className="main-content">
        {!currentAccount ? (
          <div className="welcome">
            <h2>Welcome to Walrus NFT Minter</h2>
            <p>Please connect your Sui wallet to get started</p>
          </div>
        ) : (
          <div className="upload-section">
            <div className="form-group">
              <label htmlFor="file-input">Select Image (JPG, PNG)</label>
              <input
                id="file-input"
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                disabled={isUploading || isMinting}
              />
              {selectedFile && (
                <p className="file-info">✓ {selectedFile.name}</p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="nft-name">NFT Name*</label>
              <input
                id="nft-name"
                type="text"
                value={nftName}
                onChange={(e) => setNftName(e.target.value)}
                placeholder="Enter NFT name"
                disabled={isUploading || isMinting}
              />
            </div>

            <div className="form-group">
              <label htmlFor="nft-description">Description (Optional)</label>
              <textarea
                id="nft-description"
                value={nftDescription}
                onChange={(e) => setNftDescription(e.target.value)}
                placeholder="Enter NFT description"
                disabled={isUploading || isMinting}
              />
            </div>

            <button
              onClick={handleUploadAndMint}
              disabled={!selectedFile || !nftName || isUploading || isMinting}
              className="mint-button"
            >
              {isUploading ? 'Uploading to Walrus...' : isMinting ? 'Minting NFT...' : 'Upload & Mint NFT'}
            </button>

            {result && (
              <div className="result-container">
                <h3>✓ NFT Minted Successfully!</h3>
                <div className="result-item">
                  <span className="label">Blob ID:</span>
                  <code>{result.blobId}</code>
                </div>
                {result.txDigest && (
                  <div className="result-item">
                    <span className="label">Transaction Digest:</span>
                    <code>{result.txDigest}</code>
                  </div>
                )}
                {result.packageId && result.packageId !== '0x0' && (
                  <div className="result-item">
                    <span className="label">Package ID:</span>
                    <code>{result.packageId}</code>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
