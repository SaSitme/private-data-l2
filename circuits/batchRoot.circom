pragma circom 2.0.0;

include "../node_modules/circomlib/circuits/poseidon.circom";

template BatchRoot4() {
    signal input leaves[4];
    signal input expectedRoot;

    component h12 = Poseidon(2);
    h12.inputs[0] <== leaves[0];
    h12.inputs[1] <== leaves[1];

    component h34 = Poseidon(2);
    h34.inputs[0] <== leaves[2];
    h34.inputs[1] <== leaves[3];

    component root = Poseidon(2);
    root.inputs[0] <== h12.out;
    root.inputs[1] <== h34.out;

    expectedRoot === root.out;
}

component main {public [expectedRoot, leaves]} = BatchRoot4();
