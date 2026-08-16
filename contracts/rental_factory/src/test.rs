#![cfg(test)]

use super::*;
use soroban_sdk::{testutils::Address as _, Address, Env};

#[test]
fn test_factory_initialization() {
    let env = Env::default();
    let contract_id = env.register_contract(None, RentalFactory);
    let client = RentalFactoryClient::new(&env, &contract_id);
    let admin = Address::generate(&env);

    client.initialize(&admin);
}
