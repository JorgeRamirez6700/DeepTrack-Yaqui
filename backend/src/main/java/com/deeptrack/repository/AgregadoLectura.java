package com.deeptrack.repository;

/** Proyección escalar: una fila por sonda y periodo, sin materializar entidades Lectura. */
public record AgregadoLectura(String idSonda, int anio, int mes, int dia,
                              long cantidad, double promedio, double minimo, double maximo) {}
