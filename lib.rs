use anchor_lang::prelude::*;
use anchor_lang::system_program;

declare_id!("FDkZ1HCR1Khh888RiYE8cNUH7rb6CSdMNYpYsrc4pWYo");


#[program]
pub mod faucet {
    use super::*;

    pub fn claim(ctx: Context<Claim>) -> Result<()> {
        let clock = Clock::get()?;
        let now = clock.unix_timestamp;

        let state = &mut ctx.accounts.faucet_state;

        // rate limit: مرة كل 24 ساعة
        if state.last_claim != 0 {
            require!(
                now - state.last_claim >= 86400,
                FaucetError::TooSoon
            );
        }

        // 0.01 SOL
        let amount: u64 = 10_000_000;

        let cpi_accounts = system_program::Transfer {
            from: ctx.accounts.faucet.to_account_info(),
            to: ctx.accounts.user.to_account_info(),
        };

        let cpi_ctx = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            cpi_accounts,
        );

        system_program::transfer(cpi_ctx, amount)?;

        state.last_claim = now;

        Ok(())
    }
}

#[derive(Accounts)]
pub struct Claim<'info> {
    /// CHECK: User receiving SOL, does not need to sign
    #[account(mut)]
    pub user: AccountInfo<'info>,

    #[account(mut)]
    pub faucet: Signer<'info>,

    #[account(
        init_if_needed,
        payer = faucet,
        space = 8 + FaucetState::SIZE,
        seeds = [b"faucet", user.key().as_ref()],
        bump
    )]
    pub faucet_state: Account<'info, FaucetState>,

    pub system_program: Program<'info, System>,
}

#[account]
pub struct FaucetState {
    pub last_claim: i64,
}

impl FaucetState {
    pub const SIZE: usize = 8;
}

#[error_code]
pub enum FaucetError {
    #[msg("You must wait before claiming again")]
    TooSoon,
}
