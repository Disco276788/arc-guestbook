// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
// Sign a guestbook with a message + small fee; owner collects fees.
contract ArcGuestbook {
    uint256 public signFee = 1e17;
    address public owner;
    struct Entry { address signer; string name; string message; uint256 tip; uint256 at; }
    Entry[] public entries;
    event Signed(uint256 indexed id, address signer, string name);
    constructor() { owner = msg.sender; }
    function sign(string calldata name, string calldata message) external payable {
        require(msg.value >= signFee, "Fee too low");
        entries.push(Entry(msg.sender, name, message, msg.value, block.timestamp));
        (bool ok,) = payable(owner).call{value: msg.value}(""); require(ok,"f");
        emit Signed(entries.length-1, msg.sender, name);
    }
    function getEntries(uint256 offset, uint256 count) external view returns (Entry[] memory) {
        uint256 len = entries.length;
        if (offset >= len) return new Entry[](0);
        uint256 n = offset + count > len ? len - offset : count;
        Entry[] memory result = new Entry[](n);
        for (uint256 i=0;i<n;i++) result[i] = entries[len-1-offset-i];
        return result;
    }
    function setFee(uint256 f) external { require(msg.sender==owner,"no"); signFee=f; }
    function total() external view returns (uint256) { return entries.length; }
}