/**
 * Lautstärke-Zustände für Ereignis-Handler
 */
enum LautstaerkeZustand {
    //% block="leise"
    Leise = 1,
    //% block="laut"
    Laut = 2
}

/**
 * Lautstärke-Ereignisse für Calliope mini
 */
//% color=#7c3aed weight=100 icon="\uf130" block="Lautstärke"
//% groups=['Ereignisse', 'Schwellenwerte']
namespace lautstaerke {
    // Schwellenwert-Speicher
    let schwelleLeise = 50;
    let schwelleLaut = 150;
    let letzterZustand: LautstaerkeZustand = null;

    // Handler-Speicher (Flag-System!)
    let leiseHandler: () => void = null;
    let lautHandler: () => void = null;

    // Flag: Läuft gerade ein Handler?
    let handlerLäuft = false;

    /**
     * Wird ausgeführt wenn sich der Lautstärke-Zustand ändert
     * @param zustand der zu erkennende Lautstärkezustand
     * @param handler Code der ausgeführt wird
     */
    //% blockId=lautstaerke_on_changed
    //% block="wenn Lautstärke $zustand"
    //% weight=100 group="Ereignisse"
    export function wennLautstaerkeWechselt(
        zustand: LautstaerkeZustand, 
        handler: () => void
    ): void {
        // Handler speichern (Flag-System, keine Events!)
        if (zustand === LautstaerkeZustand.Leise) {
            leiseHandler = handler;
        } else {
            lautHandler = handler;
        }
    }

    /**
     * Speichert die Normal-Lautstärke (wie laut es ist wenn es "normal" ist) und berechnet den Schwellenwert
     * @param normalLautstaerke die gemessene Lautstärke in normaler Umgebung (0-255)
     * @param abstand wie viel leiser der Schwellenwert sein soll (Standard: 10)
     */
    //% blockId=lautstaerke_set_reference
    //% block="speichere Normal-Lautstärke $normalLautstaerke || Abstand $abstand"
    //% normalLautstaerke.min=0 normalLautstaerke.max=255 normalLautstaerke.defl=80
    //% abstand.min=1 abstand.max=100 abstand.defl=10
    //% expandableArgumentMode="toggle"
    //% weight=95 group="Schwellenwerte"
    export function setzeReferenzlautstaerke(normalLautstaerke: number, abstand: number = 10): void {
        // Berechne Schwellenwert
        const schwellenwert = normalLautstaerke - abstand;

        // Setze beide Schwellen auf denselben Wert (KEINE Hysterese!)
        schwelleLaut = schwellenwert;
        schwelleLeise = schwellenwert;

        // Sicherstellen dass Schwellenwert nicht negativ wird
        if (schwelleLeise < 0) {
            schwelleLeise = 0;
            schwelleLaut = 0;
        }

        // Reset Zustand
        letzterZustand = null;
    }

    /**
     * Setzt beide Schwellenwerte einzeln (für Fortgeschrittene)
     * @param leise Schwellenwert für leise (0-255)
     * @param laut Schwellenwert für laut (0-255)
     */
    //% blockId=lautstaerke_set_thresholds
    //% block="setze Lautstärkeschwellen leise $leise laut $laut"
    //% leise.min=0 leise.max=255 leise.defl=50
    //% laut.min=0 laut.max=255 laut.defl=150
    //% weight=85 group="Schwellenwerte"
    //% advanced=true
    export function setzeLautstaerkeschwellen(leise: number, laut: number): void {
        schwelleLeise = leise;
        schwelleLaut = laut;
    }

    /**
     * Setzt den Schwellenwert für einen Lautstärkezustand einzeln
     * @param zustand der Zustand für den der Schwellenwert gilt
     * @param wert Schwellenwert (0-255)
     */
    //% blockId=lautstaerke_set_threshold
    //% block="setze $zustand Schwellenwert auf $wert"
    //% wert.min=0 wert.max=255 wert.defl=100
    //% weight=80 group="Schwellenwerte"
    //% advanced=true
    export function setzeSchwellenwert(zustand: LautstaerkeZustand, wert: number): void {
        if (zustand === LautstaerkeZustand.Leise) {
            schwelleLeise = wert;
        } else {
            schwelleLaut = wert;
        }
    }

    /**
     * Gibt den aktuellen Lautstärkewert zurück (0-255)
     */
    //% blockId=lautstaerke_wert
    //% block="Lautstärkewert"
    //% weight=90 group="Schwellenwerte"
    export function lautstaerkewert(): number {
        return input.soundLevel();
    }

    /**
     * Gibt den aktuellen Leise-Schwellenwert zurück (zum Debuggen)
     */
    //% blockId=lautstaerke_leise_schwelle
    //% block="Leise-Schwelle"
    //% weight=70 group="Schwellenwerte"
    //% advanced=true
    export function leiseSchwelle(): number {
        return schwelleLeise;
    }

    /**
     * Gibt den aktuellen Laut-Schwellenwert zurück (zum Debuggen)
     */
    //% blockId=lautstaerke_laut_schwelle
    //% block="Laut-Schwelle"
    //% weight=69 group="Schwellenwerte"
    //% advanced=true
    export function lautSchwelle(): number {
        return schwelleLaut;
    }

    /**
     * Prüft ob es aktuell leise ist
     */
    //% blockId=lautstaerke_ist_leise
    //% block="ist leise"
    //% weight=85 group="Schwellenwerte"
    export function istLeise(): boolean {
        return input.soundLevel() <= schwelleLeise;
    }

    /**
     * Prüft ob es aktuell laut ist
     */
    //% blockId=lautstaerke_ist_laut
    //% block="ist laut"
    //% weight=84 group="Schwellenwerte"
    export function istLaut(): boolean {
        return input.soundLevel() > schwelleLaut;
    }

    /**
     * Interne Funktion: Führt Handler aus und prüft danach sofort nochmal
     */
    function führeHandlerAus(zustand: LautstaerkeZustand): void {
        handlerLäuft = true;

        // Handler ausführen
        if (zustand === LautstaerkeZustand.Leise && leiseHandler !== null) {
            leiseHandler();
        } else if (zustand === LautstaerkeZustand.Laut && lautHandler !== null) {
            lautHandler();
        }

        handlerLäuft = false;

        // SOFORT nach Handler: Nochmal prüfen!
        basic.pause(10);
        prüfeUndReagiere();
    }

    /**
     * Interne Funktion: Prüft Zustand und führt Handler aus wenn nötig
     */
    function prüfeUndReagiere(): void {
        if (handlerLäuft) return;

        const level = input.soundLevel();
        let aktuellerZustand: LautstaerkeZustand = null;

        // Zustand bestimmen
        if (level <= schwelleLeise) {
            aktuellerZustand = LautstaerkeZustand.Leise;
        } else if (level >= schwelleLaut) {
            aktuellerZustand = LautstaerkeZustand.Laut;
        }

        // Wenn Zustand sich geändert hat → Handler ausführen!
        if (aktuellerZustand !== null && aktuellerZustand !== letzterZustand) {
            letzterZustand = aktuellerZustand;
            führeHandlerAus(aktuellerZustand);
        }
    }

    // Background-Loop: Schneller Check + Flag-System + Auto-ReCheck
    control.inBackground(() => {
        // Erster Aufruf aktiviert Sensor
        input.soundLevel();
        basic.pause(100);

        while (true) {
            prüfeUndReagiere();
            basic.pause(20);
        }
    });
}
