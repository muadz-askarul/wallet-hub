# Wallet Hub

A personal finance tracker for money split across wallets and pockets, with scheduled bills, reminders, and automatic repeating transactions.

## Language

**Wallet**:
A container that groups pockets. A wallet's balance is the sum of its pockets' balances; money is never recorded against a wallet directly.
_Avoid_: Account, card, sub-wallet

**Pocket**:
The place money actually sits. Every transaction names a source pocket, and a pocket belongs to exactly one wallet.
_Avoid_: Account, balance, sub-wallet

**Transaction**:
A recorded movement of money, stamped with a date and time, and typed as income, expense, or transfer.
_Avoid_: Entry, record, item

**Transfer**:
A transaction that moves money between two pockets, naming both a source and a destination. It is a single movement, not an expense plus an income.
_Avoid_: Move, top-up, withdrawal

**Schedule**:
A transaction template with a recurrence period, a clock time, and an optional end day. The clock time belongs to the schedule and carries to every occurrence; the end day covers the whole of that day.
_Avoid_: Recurring transaction, automation, plan

**Reminder**:
A schedule that records nothing by itself. The user confirms it when paid, and that confirmation advances it to its next occurrence.
_Avoid_: Bill, todo, alert

**Auto-Repeat**:
A schedule that records its own transaction once its due datetime has passed, without being confirmed.
_Avoid_: Subscription, automatic transaction

**Category**:
The classification of an income or expense. A category is either income or expense, never both.
_Avoid_: Tag, label, type

**Category sequence**:
The user-chosen order of categories within one type. Income and expense each keep their own sequence.
_Avoid_: Sort order, position, priority

**Balance Adjustment**:
A seeded category used by transactions that reconcile a pocket's balance after an edit, rather than a real spend or income. It is not offered in the category picker.
_Avoid_: Correction, manual entry

**Overdraft**:
A projected shortfall: a pocket whose current balance, plus remaining scheduled income and minus remaining scheduled outgoing through the end of the month, would end below zero.
_Avoid_: Negative balance, deficit
