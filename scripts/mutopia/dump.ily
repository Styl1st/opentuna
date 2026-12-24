% Écrit chaque note jouée sur la sortie standard, pour convert.py.
#(define contexts 0)
#(define (Dump_engraver ctx)
  (define number (begin (set! contexts (1+ contexts)) contexts))
  (define (now) (ly:context-current-moment ctx))
  (define (out kind . fields)
    (let ((staff (ly:context-find ctx 'Staff)))
      (format #t "@~a\n"
        (string-join
          (map (lambda (field) (format #f "~a" field))
            (append (list kind (if staff (ly:context-id staff) "") (ly:context-id ctx) number
                          (ly:moment-main (now)))
                    fields))
          "|"))))
  (define (articulation event class property)
    (let ((found (find (lambda (e) (ly:in-event-class? e class))
                       (ly:event-property event 'articulations '()))))
      (if found (ly:event-property found property) "")))
  (make-engraver
    (listeners
      ((note-event engraver event)
        (out "N" (ly:moment-grace (now))
          (ly:moment-main (ly:duration-length (ly:event-property event 'duration)))
          (ly:pitch-semitones (ly:event-property event 'pitch))
          (articulation event 'fingering-event 'digit)
          (articulation event 'string-number-event 'string-number)
          (if (equal? "" (articulation event 'tie-event 'class)) 0 1)
          (ly:context-property ctx 'timeSignatureFraction)))
      ((tie-event engraver event) (out "T"))
      ((text-script-event engraver event)
        (out "X" (markup->string (ly:event-property event 'text)))))))
\layout { \context { \Voice \consists #Dump_engraver } }
