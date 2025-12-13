# Key-Value Store Contract

The `kv-store` contract is a simple, permissionless key-value store. It allows any principal (user or contract) to store a pair of integers. The key is the principal of the caller, and the value is a tuple containing two integers.

## Functions

### `get-value`

This function retrieves the stored value for a given principal.

**Parameters:**

*   `key` (principal): The principal whose value you want to retrieve.

**Returns:**

*   If the key exists in the store, it returns `(ok v2)` where `v2` is the second integer in the stored tuple.
*   If the key does not exist, it returns `(err 0)`.

### `set-value`

This function stores a value for the calling principal.

**Parameters:**

*   `key` (principal): This parameter is currently ignored by the function. The contract uses the `tx-sender` (the principal of the transaction sender) as the key.

**Behavior:**

This function sets the value for the `tx-sender` to a fixed tuple: `{v1: 100, v2: 7}`. It will overwrite any existing value for that principal.

**Returns:**

*   `(ok true)` on successful execution.

## Usage Example

Here is how you can interact with the `kv-store` contract:

1.  **Set a value:** A user calls the `set-value` function. The contract will store the tuple `{v1: 100, v2: 7}` with the user's principal as the key.
2.  **Get the value:** Anyone can then call the `get-value` function with that user's principal. The function will return `(ok 7)`.
3.  **Get a non-existent value:** If `get-value` is called with a principal that has not set a value, it will return `(err 0)`.
