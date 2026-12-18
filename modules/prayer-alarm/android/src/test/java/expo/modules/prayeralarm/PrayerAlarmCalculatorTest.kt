package expo.modules.prayeralarm

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs

class PrayerAlarmCalculatorTest {

    // ==========================================
    // EXPECTED PRAYER NAMES
    // ==========================================

    private val prayerNames = listOf(
        "Fajr",
        "Dhuhr",
        "Asr",
        "Maghrib",
        "Isha"
    )

    // ==========================================
    // COMPARE JAVASCRIPT AND NATIVE CALCULATIONS
    // ==========================================

    @Test
    fun compareJavaScriptAndNativePrayerTimings() {

        val resource = requireNotNull(
            javaClass.getResourceAsStream(
                "/prayer-calculation-cases.tsv"
            )
        ) {
            "Prayer calculation fixture is missing."
        }

        val rows = resource
            .bufferedReader(Charsets.UTF_8)
            .use { it.readLines() }
            .drop(1)
            .filter { it.isNotBlank() }

        assertEquals(
            "Unexpected daily test case count.",
            200,
            rows.size
        )

        val mismatches = mutableListOf<String>()

        var totalComparisons = 0

        var matchedTimings = 0

        var maximumDifferenceMs = 0L

        // ======================================
        // PROCESS EACH DAILY CALCULATION CASE
        // ======================================

        rows.forEach { row ->

            val columns = row.split('\t')

            assertEquals(
                "Invalid fixture row.",
                12,
                columns.size
            )

            val locationId = columns[0]

            val latitude = columns[1].toDouble()

            val longitude = columns[2].toDouble()

            val timeZone = columns[3]

            val dateKey = columns[4]

            val calculationMethod = columns[5]

            val asrCalculation = columns[6]

            // ==================================
            // CALCULATE NATIVE PRAYER TIMINGS
            // ==================================

            val nativeTimings =
                PrayerAlarmCalculator.calculate(

                    dateKey = dateKey,

                    latitude = latitude,

                    longitude = longitude,

                    calculationMethod =
                        calculationMethod,

                    asrCalculation =
                        asrCalculation
                )

            // ==================================
            // COMPARE ALL FIVE PRAYER TIMINGS
            // ==================================

            prayerNames.forEachIndexed { index, prayer ->

                val expectedMs =
                    columns[7 + index].toLong()

                val actualMs =
                    nativeTimings.getValue(prayer)

                val differenceMs =
                    abs(actualMs - expectedMs)

                totalComparisons++

                maximumDifferenceMs = maxOf(
                    maximumDifferenceMs,
                    differenceMs
                )

                if (differenceMs == 0L) {

                    matchedTimings++

                } else {

                    mismatches.add(
                        "$locationId | " +
                            "$timeZone | " +
                            "$dateKey | " +
                            "$calculationMethod | " +
                            "$asrCalculation | " +
                            "$prayer | " +
                            "JS=$expectedMs | " +
                            "Native=$actualMs | " +
                            "Difference=${differenceMs}ms"
                    )
                }
            }
        }

        // ======================================
        // GENERATE TEST SUMMARY
        // ======================================

        val summary = buildString {

            appendLine(
                "PRAYER CALCULATION COMPARISON"
            )

            appendLine(
                "Daily cases: ${rows.size}"
            )

            appendLine(
                "Total comparisons: $totalComparisons"
            )

            appendLine(
                "Exact matches: $matchedTimings"
            )

            appendLine(
                "Mismatches: ${mismatches.size}"
            )

            appendLine(
                "Maximum difference: ${maximumDifferenceMs}ms"
            )

            if (mismatches.isNotEmpty()) {

                appendLine()

                appendLine("First 10 mismatches:")

                mismatches.take(10).forEach {

                    appendLine(it)
                }
            }
        }

        println(summary)

        assertEquals(
            "Unexpected comparison count.",
            1000,
            totalComparisons
        )

        assertTrue(
            summary,
            mismatches.isEmpty()
        )
    }
}