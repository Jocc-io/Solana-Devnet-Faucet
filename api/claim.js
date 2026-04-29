const {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
} = require("@solana/web3.js");
const { BorshCoder } = require("@coral-xyz/anchor");

async function handler(req, res) {
  try {
    const { user } = req.body || {};
    if (!user) return res.status(400).json({ error: "Missing user" });

    const PROGRAM_ID = new PublicKey("FDkZ1HCR1Khh888RiYE8cNUH7rb6CSdMNYpYsrc4pWYo");
    const connection = new Connection("https://api.devnet.solana.com", "confirmed");

    // مفتاح الصنبور من ENV (array)
    const secret = JSON.parse(process.env.FAUCET_PRIVATE_KEY);
    const faucet = Keypair.fromSecretKey(Uint8Array.from(secret));

    const userPubkey = new PublicKey(user);

    const [faucetState] = PublicKey.findProgramAddressSync(
      [Buffer.from("faucet"), userPubkey.toBuffer()],
      PROGRAM_ID
    );

const keys = [
  { pubkey: userPubkey, isSigner: false, isWritable: true },
  { pubkey: faucet.publicKey, isSigner: true, isWritable: true },
  { pubkey: faucetState, isSigner: false, isWritable: true },
  { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
];

// Generate claim instruction discriminator using Anchor sighash
const discriminator = Buffer.alloc(8);
const crypto = require("crypto");
const hash = crypto.createHash("sha256").update("global:claim").digest();
hash.copy(discriminator);

const data = discriminator;

const ix = {
  keys,
  programId: PROGRAM_ID,
  data,
};



    const tx = new Transaction().add(ix);
    tx.feePayer = faucet.publicKey;

    const sig = await connection.sendTransaction(tx, [faucet]);
    await connection.confirmTransaction(sig, "confirmed");

    res.status(200).json({ success: true, tx: sig });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

module.exports = handler;
module.exports.config = { api: { bodyParser: true } };
