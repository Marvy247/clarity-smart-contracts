;; A multi-signature wallet contract
(define-data-var owners (list 5 principal) (list))
(define-data-var required-confirmations uint u0)

(define-map transactions
  uint
  {
    recipient: principal,
    amount: uint,
    executed: bool
  }
)

(define-map confirmations
  (tuple (tx-id uint) (owner principal))
  bool
)

(define-data-var transaction-counter uint u0)

(define-public (initialize (new-owners (list 5 principal)) (new-required-confirmations uint))
  (begin
    (asserts! (is-eq tx-sender contract-caller) (err "must be called from contract deployer"))
    (var-set owners new-owners)
    (var-set required-confirmations new-required-confirmations)
    (ok true)
  )
)

(define-public (submit-transaction (recipient principal) (amount uint))
  (begin
    (asserts! (is-owner tx-sender) (err "not an owner"))
    (let ((tx-id (var-get transaction-counter)))
      (map-set transactions tx-id {
        recipient: recipient,
        amount: amount,
        executed: false
      })
      (var-set transaction-counter (+ tx-id u1))
      (ok tx-id)
    )
  )
)

(define-public (confirm-transaction (tx-id uint))
  (begin
    (asserts! (is-owner tx-sender) (err "not an owner"))
    (asserts! (is-some (map-get? transactions tx-id)) (err "transaction not found"))
    (map-set confirmations { tx-id: tx-id, owner: tx-sender } true)
    (ok true)
  )
)

(define-public (execute-transaction (tx-id uint))
  (begin
    (asserts! (is-owner tx-sender) (err "not an owner"))
    (let ((tx (unwrap! (map-get? transactions tx-id) (err "transaction not found"))))
      (asserts! (not (get executed tx)) (err "transaction already executed"))
      (let ((confirmation-count (get-confirmation-count tx-id)))
        (asserts! (>= confirmation-count (var-get required-confirmations)) (err "not enough confirmations"))
        (try! (as-contract (stx-transfer? (get amount tx) tx-sender (get recipient tx))))
        (map-set transactions tx-id (merge tx { executed: true }))
        (ok true)
      )
    )
  )
)

(define-read-only (get-transaction (tx-id uint))
  (map-get? transactions tx-id)
)

(define-read-only (get-confirmations (tx-id uint))
  (let ((owner-list (var-get owners)))
    (map (lambda (owner) (is-confirmed tx-id owner)) owner-list)
  )
)

(define-private (is-owner (user principal))
  (is-some (index-of (var-get owners) user))
)

(define-private (get-confirmation-count (tx-id uint))
  (let ((owner-list (var-get owners)))
    (fold (lambda (owner count)
      (if (is-confirmed tx-id owner)
        (+ count u1)
        count
      )
    ) owner-list u0)
  )
)

(define-private (is-confirmed (tx-id uint) (owner principal))
  (default-to false (map-get? confirmations { tx-id: tx-id, owner: owner }))
)
