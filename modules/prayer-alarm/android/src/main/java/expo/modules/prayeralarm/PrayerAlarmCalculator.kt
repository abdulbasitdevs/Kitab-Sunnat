package expo.modules.prayeralarm

import com.batoulapps.adhan2.CalculationMethod
import com.batoulapps.adhan2.Coordinates
import com.batoulapps.adhan2.HighLatitudeRule
import com.batoulapps.adhan2.Madhab
import com.batoulapps.adhan2.PrayerTimes
import com.batoulapps.adhan2.data.DateComponents
import kotlin.time.ExperimentalTime

@OptIn(ExperimentalTime::class)
internal object PrayerAlarmCalculator {

    // ==========================================
    // CALCULATE DAILY PRAYER TIMES
    // ==========================================

    fun calculate(
        dateKey: String,
        latitude: Double,
        longitude: Double,
        calculationMethod: String,
        asrCalculation: String
    ): Map<String, Long> {

        require(latitude in -90.0..90.0)

        require(longitude in -180.0..180.0)

        val parts = dateKey.split("-")

        require(parts.size == 3) {
            "Invalid prayer date."
        }

        val date = DateComponents(
            parts[0].toInt(),
            parts[1].toInt(),
            parts[2].toInt()
        )

        val coordinates = Coordinates(
            latitude,
            longitude
        )

        val method = when (calculationMethod) {

            "Karachi" ->
                CalculationMethod.KARACHI

            "MuslimWorldLeague" ->
                CalculationMethod.MUSLIM_WORLD_LEAGUE

            "Egyptian" ->
                CalculationMethod.EGYPTIAN

            "UmmAlQura" ->
                CalculationMethod.UMM_AL_QURA

            "NorthAmerica" ->
                CalculationMethod.NORTH_AMERICA

            else -> throw IllegalArgumentException(
                "Unsupported prayer calculation method."
            )
        }

        val madhab = when (asrCalculation) {

            "hanafi" -> Madhab.HANAFI

            "standard" -> Madhab.SHAFI

            else -> throw IllegalArgumentException(
                "Unsupported Asr calculation."
            )
        }

   val parameters = method.parameters.copy(
    madhab = madhab,
    highLatitudeRule = HighLatitudeRule.MIDDLE_OF_THE_NIGHT
)

        val result = PrayerTimes(
            coordinates,
            date,
            parameters
        )

        return linkedMapOf(

            "Fajr" to
                result.fajr.toEpochMilliseconds(),

            "Dhuhr" to
                result.dhuhr.toEpochMilliseconds(),

            "Asr" to
                result.asr.toEpochMilliseconds(),

            "Maghrib" to
                result.maghrib.toEpochMilliseconds(),

            "Isha" to
                result.isha.toEpochMilliseconds()
        )
    }
}