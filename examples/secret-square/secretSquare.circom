pragma circom 2.0.0;

template SecretSquare() {
    signal input secret;
    signal output result;

    result <== secret * secret;
}

component main = SecretSquare();