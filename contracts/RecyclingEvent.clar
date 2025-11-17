;; RecyclingEvent.clar

(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-MATERIAL u101)
(define-constant ERR-INVALID-AMOUNT u102)
(define-constant ERR-INVALID-LOCATION u103)
(define-constant ERR-INVALID-PROOF-HASH u104)
(define-constant ERR-INVALID-TIMESTAMP u105)
(define-constant ERR-EVENT-ALREADY-EXISTS u106)
(define-constant ERR-EVENT-NOT-FOUND u107)
(define-constant ERR-ALREADY-VERIFIED u108)
(define-constant ERR-VERIFICATION-FAILED u109)
(define-constant ERR-MINT-FAILED u110)
(define-constant ERR-MAX-EVENTS-EXCEEDED u111)
(define-constant ERR-INVALID-USER u112)
(define-constant ERR-INVALID-REWARD-AMOUNT u113)
(define-constant ERR-ORACLE-NOT-SET u114)
(define-constant ERR-INVALID-MATERIAL-TYPE u115)
(define-constant ERR-INVALID-WEIGHT-UNIT u116)
(define-constant ERR-INVALID-CATEGORY u117)

(define-data-var next-event-id uint u0)
(define-data-var max-events uint u50000)
(define-data-var oracle-principal (optional principal) none)
(define-data-var default-reward-rate uint u10)
(define-data-var verification-fee uint u50)

(define-map events
  uint
  {
    user: principal,
    material: (string-utf8 50),
    amount: uint,
    unit: (string-utf8 10),
    location: (string-utf8 100),
    timestamp: uint,
    proof-hash: (string-ascii 64),
    verified: bool,
    category: (string-utf8 20),
    reward-claimed: bool
  }
)

(define-map events-by-user
  { user: principal, event-id: uint }
  bool
)

(define-map events-by-location
  (string-utf8 100)
  (list 100 uint)
)

(define-map verification-records
  uint
  {
    verifier: principal,
    verification-timestamp: uint,
    fee-paid: bool
  }
)

(define-map proof-hashes
  (string-ascii 64)
  uint
)

(define-read-only (get-event (id uint))
  (map-get? events id)
)

(define-read-only (get-events-by-user (user principal))
  (ok (list {}))
)

(define-read-only (get-event-count)
  (ok (var-get next-event-id))
)

(define-read-only (is-event-verified (id uint))
  (match (map-get? events id)
    event (ok (get verified event))
    (err ERR-EVENT-NOT-FOUND)
  )
)

(define-private (validate-material (mat (string-utf8 50)))
  (if (or
        (is-eq mat "plastic")
        (is-eq mat "paper")
        (is-eq mat "metal")
        (is-eq mat "glass")
        (is-eq mat "organic")
      )
    (ok true)
    (err ERR-INVALID-MATERIAL)
  )
)

(define-private (validate-amount (amt uint))
  (if (and (> amt u0) (<= amt u10000))
    (ok true)
    (err ERR-INVALID-AMOUNT)
  )
)

(define-private (validate-location (loc (string-utf8 100)))
  (if (and (> (len loc) u0) (<= (len loc) u100))
    (ok true)
    (err ERR-INVALID-LOCATION)
  )
)

(define-private (validate-proof-hash (hash (string-ascii 64)))
  (if (is-eq (len hash) u64)
      (ok true)
      (err ERR-INVALID-PROOF-HASH)
  )
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
    (ok true)
    (err ERR-INVALID-TIMESTAMP)
  )
)

(define-private (validate-unit (unit (string-utf8 10)))
  (if (or (is-eq unit "kg") (is-eq unit "lbs"))
    (ok true)
    (err ERR-INVALID-WEIGHT-UNIT)
  )
)

(define-private (validate-category (cat (string-utf8 20)))
  (if (or
        (is-eq cat "household")
        (is-eq cat "industrial")
        (is-eq cat "commercial")
      )
    (ok true)
    (err ERR-INVALID-CATEGORY)
  )
)

(define-private (validate-oracle (caller principal))
  (match (var-get oracle-principal)
    oracle (if (is-eq caller oracle) (ok true) (err ERR-NOT-AUTHORIZED))
    (err ERR-ORACLE-NOT-SET)
  )
)

(define-private (validate-user-registered (user principal))
  (if (is-eq user tx-sender)
    (ok true)
    (err ERR-INVALID-USER)
  )
)

(define-public (set-oracle (new-oracle principal))
  (begin
    (asserts! (is-eq tx-sender contract-caller) (err ERR-NOT-AUTHORIZED))
    (var-set oracle-principal (some new-oracle))
    (ok true)
  )
)

(define-public (set-default-reward-rate (new-rate uint))
  (begin
    (asserts! (is-eq tx-sender contract-caller) (err ERR-NOT-AUTHORIZED))
    (asserts! (<= new-rate u100) (err ERR-INVALID-REWARD-AMOUNT))
    (var-set default-reward-rate new-rate)
    (ok true)
  )
)

(define-public (set-verification-fee (new-fee uint))
  (begin
    (asserts! (is-eq tx-sender contract-caller) (err ERR-NOT-AUTHORIZED))
    (asserts! (>= new-fee u0) (err u500))
    (var-set verification-fee new-fee)
    (ok true)
  )
)

(define-public (submit-event
  (material (string-utf8 50))
  (amount uint)
  (unit (string-utf8 10))
  (location (string-utf8 100))
  (proof-hash (string-ascii 64))
  (category (string-utf8 20))
)
  (let (
    (next-id (var-get next-event-id))
    (current-max (var-get max-events))
  )
    (asserts! (< next-id current-max) (err ERR-MAX-EVENTS-EXCEEDED))
    (try! (validate-material material))
    (try! (validate-amount amount))
    (try! (validate-unit unit))
    (try! (validate-location location))
    (try! (validate-proof-hash proof-hash))
    (try! (validate-category category))
    (try! (validate-user-registered tx-sender))
    (asserts! (is-none (map-get? events next-id)) (err ERR-EVENT-ALREADY-EXISTS))
    (asserts! (is-none (map-get? proof-hashes proof-hash)) (err ERR-EVENT-ALREADY-EXISTS))
    (map-set events next-id
      {
        user: tx-sender,
        material: material,
        amount: amount,
        unit: unit,
        location: location,
        timestamp: block-height,
        proof-hash: proof-hash,
        verified: false,
        category: category,
        reward-claimed: false
      }
    )
    (map-set events-by-user { user: tx-sender, event-id: next-id } true)
    (let (
      (existing-locs (unwrap! (map-get? events-by-location location) (list next-id)))
    )
      (map-set events-by-location location (append existing-locs next-id))
    )
    (map-set proof-hashes proof-hash next-id)
    (var-set next-event-id (+ next-id u1))
    (print { event: "recycling-submitted", id: next-id })
    (ok next-id)
  )
)

(define-public (verify-event (event-id uint) (verified bool))
  (begin
    (try! (validate-oracle tx-sender))
    (match (map-get? events event-id)
      event
        (begin
          (asserts! (not (get verified event)) (err ERR-ALREADY-VERIFIED))
          (if verified
            (begin
              (try! (stx-transfer? (var-get verification-fee) tx-sender contract-caller))
              (map-set verification-records event-id
                {
                  verifier: tx-sender,
                  verification-timestamp: block-height,
                  fee-paid: true
                }
              )
            )
            (ok false)
          )
          (map-set events event-id
            {
              user: (get user event),
              material: (get material event),
              amount: (get amount event),
              unit: (get unit event),
              location: (get location event),
              timestamp: (get timestamp event),
              proof-hash: (get proof-hash event),
              verified: verified,
              category: (get category event),
              reward-claimed: (get reward-claimed event)
            }
          )
          (if verified
            (print { event: "event-verified", id: event-id })
            (print { event: "event-rejected", id: event-id })
          )
          (ok verified)
        )
      (err ERR-EVENT-NOT-FOUND)
    )
  )
)

(define-public (reward-event (event-id uint) (reward-amount uint))
  (let (
    (event (map-get? events event-id))
    (token-contract .recycle-token)
  )
    (match event
      e
        (begin
          (asserts! (get verified e) (err ERR-VERIFICATION-FAILED))
          (asserts! (not (get reward-claimed e)) (err u600))
          (asserts! (> reward-amount u0) (err ERR-INVALID-REWARD-AMOUNT))
          (let (
            (mint-result (contract-call? token-contract mint reward-amount (get user e)))
          )
            (match mint-result
              success
                (begin
                  (map-set events event-id
                    {
                      user: (get user e),
                      material: (get material e),
                      amount: (get amount e),
                      unit: (get unit e),
                      location: (get location e),
                      timestamp: (get timestamp e),
                      proof-hash: (get proof-hash e),
                      verified: (get verified e),
                      category: (get category e),
                      reward-claimed: true
                    }
                  )
                  (print { event: "reward-issued", id: event-id, amount: reward-amount })
                  (ok success)
                )
              error (err ERR-MINT-FAILED)
            )
          )
        )
      (err ERR-EVENT-NOT-FOUND)
    )
  )
)

(define-public (batch-verify-events (event-ids (list 20 uint)) (verified bool))
  (begin
    (try! (validate-oracle tx-sender))
    (fold
      (lambda (id result)
        (if result
          (try! (verify-event id verified))
          (err u700)
        )
      )
      event-ids
      true
    )
  )
)

(define-public (get-events-by-location-read (loc (string-utf8 100)))
  (map-get? events-by-location loc)
)