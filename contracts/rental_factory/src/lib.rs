#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, token};

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum AgreementStatus {
    Pending,   // Waiting for deposit
    Active,    // Deposit paid, lease ongoing
    Completed, // Deposit released, lease over
    Terminated // Ended early
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RentalAgreement {
    pub id: u64,
    pub landlord: Address,
    pub tenant: Address,
    pub token: Address, // e.g., USDC or XLM
    pub rent: i128,
    pub deposit: i128,
    pub start_date: u64,
    pub end_date: u64,
    pub status: AgreementStatus,
}

#[contracttype]
pub enum DataKey {
    Admin,
    AgreementCounter,
    Agreement(u64),
}

#[contract]
pub struct RentalFactory;

#[contractimpl]
impl RentalFactory {
    pub fn initialize(env: Env, admin: Address) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("already initialized")
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::AgreementCounter, &0u64);
    }

    pub fn create_agreement(
        env: Env,
        landlord: Address,
        tenant: Address,
        token: Address,
        rent: i128,
        deposit: i128,
        start_date: u64,
        end_date: u64,
    ) -> u64 {
        landlord.require_auth();

        let mut counter: u64 = env.storage().instance().get(&DataKey::AgreementCounter).unwrap_or(0);
        counter += 1;

        let agreement = RentalAgreement {
            id: counter,
            landlord,
            tenant,
            token,
            rent,
            deposit,
            start_date,
            end_date,
            status: AgreementStatus::Pending,
        };

        env.storage().persistent().set(&DataKey::Agreement(counter), &agreement);
        env.storage().instance().set(&DataKey::AgreementCounter, &counter);

        counter
    }

    pub fn pay_deposit(env: Env, agreement_id: u64) {
        let mut agreement: RentalAgreement = env
            .storage()
            .persistent()
            .get(&DataKey::Agreement(agreement_id))
            .expect("agreement not found");

        if agreement.status != AgreementStatus::Pending {
            panic!("agreement is not pending");
        }

        agreement.tenant.require_auth();

        let token_client = token::Client::new(&env, &agreement.token);
        // Transfer deposit from tenant to contract
        token_client.transfer(&agreement.tenant, &env.current_contract_address(), &agreement.deposit);

        agreement.status = AgreementStatus::Active;
        env.storage().persistent().set(&DataKey::Agreement(agreement_id), &agreement);
    }

    pub fn pay_rent(env: Env, agreement_id: u64, amount: i128) {
        let agreement: RentalAgreement = env
            .storage()
            .persistent()
            .get(&DataKey::Agreement(agreement_id))
            .expect("agreement not found");

        if agreement.status != AgreementStatus::Active {
            panic!("agreement is not active");
        }

        agreement.tenant.require_auth();

        let token_client = token::Client::new(&env, &agreement.token);
        // Transfer rent directly to the landlord
        token_client.transfer(&agreement.tenant, &agreement.landlord, &amount);
    }

    pub fn release_deposit(env: Env, agreement_id: u64, deduction: i128) {
        let mut agreement: RentalAgreement = env
            .storage()
            .persistent()
            .get(&DataKey::Agreement(agreement_id))
            .expect("agreement not found");

        if agreement.status != AgreementStatus::Active {
            panic!("agreement is not active");
        }

        agreement.landlord.require_auth();

        if deduction > agreement.deposit {
            panic!("deduction exceeds deposit");
        }

        let refund = agreement.deposit - deduction;
        let token_client = token::Client::new(&env, &agreement.token);

        // Refund tenant
        if refund > 0 {
            token_client.transfer(&env.current_contract_address(), &agreement.tenant, &refund);
        }

        // Pay deduction to landlord
        if deduction > 0 {
            token_client.transfer(&env.current_contract_address(), &agreement.landlord, &deduction);
        }

        agreement.status = AgreementStatus::Completed;
        env.storage().persistent().set(&DataKey::Agreement(agreement_id), &agreement);
    }

    pub fn get_agreement(env: Env, agreement_id: u64) -> RentalAgreement {
        env.storage()
            .persistent()
            .get(&DataKey::Agreement(agreement_id))
            .expect("agreement not found")
    }
}

#[cfg(test)]
mod test;

