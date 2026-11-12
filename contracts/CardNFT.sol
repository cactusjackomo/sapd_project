// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract CardNFT is ERC721, Ownable {
    uint256 private _nextTokenId = 1;
    string private _baseURIString;

    constructor(string memory baseURI_) ERC721("Friends Battle Card", "FBC") Ownable(msg.sender) {
        _baseURIString = baseURI_;
    }

    function mint(address to) external onlyOwner returns (uint256) {
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        return tokenId;
    }

    function _baseURI() internal view override returns (string memory) {
        return _baseURIString;
    }
}