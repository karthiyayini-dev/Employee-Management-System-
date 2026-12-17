package com.empaxis.util;

import java.util.List;

public final class CsvExportUtil {

    private CsvExportUtil() {
    }

    public static String escapeCsv(Object value) {
        if (value == null) {
            return "";
        }
        String str = value.toString();
        // Prevent CSV formula injection in spreadsheet applications
        if (!str.isEmpty()) {
            char first = str.charAt(0);
            if (first == '=' || first == '+' || first == '-' || first == '@' || first == '\t' || first == '\r') {
                str = "'" + str;
            }
        }
        if (str.contains(",") || str.contains("\"") || str.contains("\n") || str.contains("\r")) {
            str = "\"" + str.replace("\"", "\"\"") + "\"";
        }
        return str;
    }

    public static String toCsvRow(List<?> values) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < values.size(); i++) {
            if (i > 0) {
                sb.append(',');
            }
            sb.append(escapeCsv(values.get(i)));
        }
        sb.append('\n');
        return sb.toString();
    }
}
