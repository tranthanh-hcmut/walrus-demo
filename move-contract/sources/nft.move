module walrus_nft::nft {
    use std::string::String;

    public struct WalrusNFT has key, store {
        id: UID,
        name: String,
        description: String,
        blob_id: String,
        image_url: String,
        creator: address,
    }

    public struct NFTCounter has key {
        id: UID,
        count: u64,
    }

    fun init(ctx: &mut TxContext) {
        let counter = NFTCounter {
            id: object::new(ctx),
            count: 0,
        };
        transfer::share_object(counter);
    }

    public fun mint_nft(
        name: String,
        description: String,
        blob_id: String,
        image_url: String,
        counter: &mut NFTCounter,
        ctx: &mut TxContext,
    ): WalrusNFT {
        let nft = WalrusNFT {
            id: object::new(ctx),
            name,
            description,
            blob_id,
            image_url,
            creator: tx_context::sender(ctx),
        };

        counter.count = counter.count + 1;

        nft
    }

    public fun get_blob_id(nft: &WalrusNFT): String {
        nft.blob_id
    }

    public fun get_name(nft: &WalrusNFT): String {
        nft.name
    }

    public fun get_creator(nft: &WalrusNFT): address {
        nft.creator
    }
}
