const crypto = require("crypto");
const { expect } = require("chai");
const { ethers } = require("hardhat");
const { anyValue } = require("@nomicfoundation/hardhat-chai-matchers/withArgs");

function sha256Bytes32(buffer) {
  return "0x" + crypto.createHash("sha256").update(buffer).digest("hex");
}

describe("PhotoRegistry", function () {
  async function deployFixture() {
    const [owner, otherWallet] = await ethers.getSigners();
    const PhotoRegistry = await ethers.getContractFactory("PhotoRegistry");
    const registry = await PhotoRegistry.deploy();
    await registry.waitForDeployment();
    return { registry, owner, otherWallet };
  }

  // Deterministic fake JPEG byte stream used to test filename invariance and 1-byte tamper detection.
  const sampleImageBytes = Buffer.from(
    "ffd8ffe000104a46494600010100000100010000ffdb004300080606070605080707070909080a0c140d0c0b0b0c1912130f",
    "hex"
  );

  it("menolak pendaftaran hash kosong (bytes32(0))", async function () {
    const { registry } = await deployFixture();
    await expect(registry.registerPhoto(ethers.ZeroHash))
      .to.be.revertedWithCustomError(registry, "EmptyPhotoHash");
  });

  it("mencatat hash foto baru, menerbitkan event PhotoRegistered, dan memverifikasi status aktif", async function () {
    const { registry, owner } = await deployFixture();
    const photoHash = sha256Bytes32(sampleImageBytes);

    const tx = await registry.registerPhoto(photoHash);
    const receipt = await tx.wait();
    const block = await ethers.provider.getBlock(receipt.blockNumber);

    await expect(tx)
      .to.emit(registry, "PhotoRegistered")
      .withArgs(photoHash, owner.address, block.timestamp);

    const [exists, creator, timestamp, revoked] = await registry.verifyPhoto(photoHash);
    expect(exists).to.equal(true);
    expect(creator).to.equal(owner.address);
    expect(timestamp).to.equal(block.timestamp);
    expect(revoked).to.equal(false);
    expect(await registry.totalRegistered()).to.equal(1n);
  });

  it("mengembalikan exists=false untuk hash yang belum terdaftar", async function () {
    const { registry } = await deployFixture();
    const unknownHash = sha256Bytes32(Buffer.from("belum-pernah-terdaftar"));

    const [exists, creator, timestamp, revoked] = await registry.verifyPhoto(unknownHash);
    expect(exists).to.equal(false);
    expect(creator).to.equal(ethers.ZeroAddress);
    expect(timestamp).to.equal(0n);
    expect(revoked).to.equal(false);
  });

  it("Skenario 4: penggantian nama berkas tanpa mengubah isi tetap menghasilkan hash yang cocok", async function () {
    const { registry } = await deployFixture();
    const originalFile = { name: "foto_asli_2026.png", bytes: Buffer.from(sampleImageBytes) };
    const renamedFile = { name: "salinan_laporan_final.png", bytes: Buffer.from(sampleImageBytes) };

    const hashOriginal = sha256Bytes32(originalFile.bytes);
    const hashRenamed = sha256Bytes32(renamedFile.bytes);
    expect(hashRenamed).to.equal(hashOriginal);

    await registry.registerPhoto(hashOriginal);
    const [exists, , , revoked] = await registry.verifyPhoto(hashRenamed);
    expect(exists).to.equal(true);
    expect(revoked).to.equal(false);
  });

  it("Skenario 5: perubahan 1 byte/piksel pada isi berkas membuat hash tidak cocok", async function () {
    const { registry } = await deployFixture();
    const originalHash = sha256Bytes32(sampleImageBytes);
    await registry.registerPhoto(originalHash);

    const tamperedBytes = Buffer.from(sampleImageBytes);
    tamperedBytes[tamperedBytes.length - 1] ^= 0x01;
    const tamperedHash = sha256Bytes32(tamperedBytes);

    expect(tamperedHash).to.not.equal(originalHash);
    const [exists] = await registry.verifyPhoto(tamperedHash);
    expect(exists).to.equal(false);
  });

  it("menolak pendaftaran ulang hash yang masih aktif", async function () {
    const { registry, otherWallet } = await deployFixture();
    const photoHash = sha256Bytes32(sampleImageBytes);

    await registry.registerPhoto(photoHash);
    await expect(registry.connect(otherWallet).registerPhoto(photoHash))
      .to.be.revertedWithCustomError(registry, "PhotoAlreadyRegistered")
      .withArgs(photoHash);
  });

  it("Skenario 6: dompet kedua ditolak saat mencoba mencabut catatan milik dompet pertama", async function () {
    const { registry, owner, otherWallet } = await deployFixture();
    const photoHash = sha256Bytes32(sampleImageBytes);

    await registry.connect(owner).registerPhoto(photoHash);
    await expect(registry.connect(otherWallet).revokePhoto(photoHash))
      .to.be.revertedWithCustomError(registry, "UnauthorizedRevoker")
      .withArgs(otherWallet.address, owner.address);

    const [exists, , , revoked] = await registry.verifyPhoto(photoHash);
    expect(exists).to.equal(true);
    expect(revoked).to.equal(false);
  });

  it("menolak pencabutan hash yang belum pernah terdaftar", async function () {
    const { registry } = await deployFixture();
    const missingHash = sha256Bytes32(Buffer.from("tidak-ada"));

    await expect(registry.revokePhoto(missingHash))
      .to.be.revertedWithCustomError(registry, "PhotoNotFound")
      .withArgs(missingHash);
  });

  it("Skenario 7: pendaftar dapat mencabut catatan, tetapi pencabutan ulang dan daftar ulang ditolak", async function () {
    const { registry, owner } = await deployFixture();
    const photoHash = sha256Bytes32(sampleImageBytes);

    await registry.connect(owner).registerPhoto(photoHash);
    await expect(registry.connect(owner).revokePhoto(photoHash))
      .to.emit(registry, "PhotoRevoked")
      .withArgs(photoHash, owner.address, anyValue);

    const [exists, creator, , revoked] = await registry.verifyPhoto(photoHash);
    expect(exists).to.equal(true);
    expect(creator).to.equal(owner.address);
    expect(revoked).to.equal(true);

    await expect(registry.connect(owner).revokePhoto(photoHash))
      .to.be.revertedWithCustomError(registry, "PhotoAlreadyRevoked")
      .withArgs(photoHash);

    await expect(registry.connect(owner).registerPhoto(photoHash))
      .to.be.revertedWithCustomError(registry, "PhotoAlreadyRegistered")
      .withArgs(photoHash);
  });

  it("Skenario 8: pemanggilan kontrak langsung tanpa UI kamera tetap diterima (batas pembuktian)", async function () {
    const { registry, otherWallet } = await deployFixture();
    const externalHash = sha256Bytes32(Buffer.from("berkas-dari-luar-kamera-web"));

    await expect(registry.connect(otherWallet).registerPhoto(externalHash))
      .to.emit(registry, "PhotoRegistered")
      .withArgs(externalHash, otherWallet.address, anyValue);

    const [exists, creator] = await registry.verifyPhoto(externalHash);
    expect(exists).to.equal(true);
    expect(creator).to.equal(otherWallet.address);
  });
});
