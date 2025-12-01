import { useState } from 'react';
import { useCurrentAccount, useSignAndExecuteTransaction } from '@mysten/dapp-kit';
import { getFullnodeUrl } from '@mysten/sui/client';
import { WalrusFile } from '@mysten/walrus';

// Initialize Walrus client
const createWalrusClient = async () => {
  const { SuiJsonRpcClient } = await import('@mysten/sui/jsonRpc');
  const { walrus } = await import('@mysten/walrus');
  
  const client = new SuiJsonRpcClient({
    url: getFullnodeUrl('testnet'),
    network: 'testnet',
  });

  return client.$extend(walrus({
    wasmUrl: 'https://unpkg.com/@mysten/walrus-wasm@latest/web/walrus_wasm_bg.wasm',
  }));
};

export function useWalrusUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const currentAccount = useCurrentAccount();
  const { mutate: signAndExecuteTransaction } = useSignAndExecuteTransaction();

  const uploadImage = async (file: File): Promise<string> => {
    if (!currentAccount) {
      throw new Error('No wallet connected');
    }

    setIsUploading(true);

    try {
      // Convert file to Uint8Array
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);

      // Get Walrus client
      const client = await createWalrusClient();

      // Create WalrusFile
      const walrusFile = WalrusFile.from({
        contents: bytes,
        identifier: file.name,
        tags: {
          'content-type': file.type,
          'file-name': file.name,
        },
      });

      // Use writeFilesFlow for browser environment
      const flow = client.walrus.writeFilesFlow({
        files: [walrusFile],
      });

      // Step 1: Encode
      await flow.encode();

      // Step 2: Register (requires wallet signature)
      const registerTx = flow.register({
        epochs: 3,
        owner: currentAccount.address,
        deletable: true,
      });

      let registerDigest: string = '';

      // Execute register transaction
      await new Promise<void>((resolve, reject) => {
        signAndExecuteTransaction(
          { transaction: registerTx },
          {
            onSuccess: (result) => {
              registerDigest = result.digest;
              console.log('Register digest:', registerDigest);
              resolve();
            },
            onError: (error) => {
              console.error('Register transaction failed:', error);
              reject(error);
            },
          }
        );
      });

      // Step 3: Upload data to storage nodes
      console.log('Uploading to storage nodes...');
      await flow.upload({ digest: registerDigest });

      // Step 4: Certify (requires wallet signature)
      const certifyTx = flow.certify();

      await new Promise<void>((resolve, reject) => {
        signAndExecuteTransaction(
          { transaction: certifyTx },
          {
            onSuccess: () => {
              console.log('Certify successful');
              resolve();
            },
            onError: (error) => {
              console.error('Certify transaction failed:', error);
              reject(error);
            },
          }
        );
      });

      // Step 5: Get the files and blobId
      const files = await flow.listFiles();
      if (files.length === 0) {
        throw new Error('No files returned from Walrus');
      }

      const blobId = files[0].blobId;
      console.log('Successfully uploaded to Walrus. BlobId:', blobId);

      return blobId;
    } catch (error) {
      console.error('Walrus upload failed:', error);
      throw error;
    } finally {
      setIsUploading(false);
    }
  };

  return {
    uploadImage,
    isUploading,
  };
}
